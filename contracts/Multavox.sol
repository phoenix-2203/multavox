// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice The SPACE ID Agent ID registry on BNB Chain (one per person, non-transferable).
/// The token id of `name.ai` is uint256(keccak256(bytes("name"))).
interface IAgentID {
    function balanceOf(address owner) external view returns (uint256);
    function ownerOf(uint256 tokenId) external view returns (address);
}

/// @title Multavox — quadratic funding where one Agent ID is one backer
/// @notice Holders back projects for free (gas only), optionally sending BNB that goes straight to the project.
/// When the round ends, the matching pool is split by how many different people backed each
/// project, using the quadratic funding formula on each backer's weight (a free base voice plus what they sent).
/// Quadratic funding only works when one person cannot pose as many; a non-transferable,
/// one-per-person Agent ID is what makes that hold.
/// @dev No owner, no admin, no fees. Backings are forwarded immediately; only the matching pool is held.
/// Not an investment: backers receive no tokens, shares or returns.
contract Multavox is ReentrancyGuard {
    IAgentID public immutable agentId;

    /// Every backer's weight starts at this much, even when they send nothing, so a free backing
    /// still counts as one person. Sending BNB adds to the weight, with diminishing effect.
    uint256 public constant VOICE = 1e15; // 0.001 BNB of virtual weight
    uint256 public constant MAX_PROJECTS = 50;
    uint256 public constant MIN_DURATION = 1 hours;
    uint256 public constant MAX_DURATION = 60 days;

    struct Round {
        address creator;
        uint64 endsAt;
        bool finalized;
        uint32 projectCount;
        uint256 pool; // matching pool in wei
        uint256 raised; // total backings in wei
        uint32 backings; // number of backing transactions
        string title;
    }

    struct Project {
        address owner; // receives backings and the match
        uint256 raised; // real BNB sent to the project, in wei
        uint256 sumSqrt; // sum over backers of sqrt(VOICE + their total)
        uint32 backers; // distinct Agent ID backers
        uint256 matched; // set at finalize
        string title;
        string link;
    }

    Round[] private _rounds;
    mapping(uint256 => mapping(uint256 => Project)) private _projects; // round => project => data
    mapping(uint256 => mapping(uint256 => mapping(address => uint256))) public backedBy; // round => project => backer => wei
    mapping(uint256 => mapping(uint256 => mapping(address => bool))) public isBacker; // round => project => backer
    mapping(uint256 => mapping(address => bool)) public hasProject; // round => owner => registered
    mapping(uint256 => mapping(address => uint256)) public funded; // round => funder => wei added to pool
    mapping(address => uint256) public claimable; // pending match payouts and refunds

    mapping(address => string) public nameOf; // verified Agent ID label (without ".ai")
    uint256 public uniqueBackers;
    mapping(address => bool) private _seenBacker;

    event NameVerified(address indexed holder, string name);
    event RoundCreated(uint256 indexed roundId, address indexed creator, string title, uint64 endsAt);
    event PoolFunded(uint256 indexed roundId, address indexed funder, uint256 amount, uint256 newPool);
    event ProjectAdded(uint256 indexed roundId, uint256 indexed projectId, address indexed owner, string title, string link);
    event Backed(
        uint256 indexed roundId, uint256 indexed projectId, address indexed backer, string name, uint256 amount, uint32 distinctBackers
    );
    event Matched(uint256 indexed roundId, uint256 indexed projectId, address indexed owner, uint256 amount);
    event RoundFinalized(uint256 indexed roundId, uint256 pool, uint256 raised, bool refunded);
    event Withdrawn(address indexed to, uint256 amount);

    error NoAgentId();
    error NameNotYours();
    error BadText();
    error BadParams();
    error UnknownRound();
    error UnknownProject();
    error RoundEnded();
    error RoundNotEnded();
    error AlreadyFinalized();
    error AlreadyHasProject();
    error TooManyProjects();
    error OwnProject();
    error TooSmall();
    error AlreadyBacked();
    error NothingToWithdraw();
    error TransferFailed();

    constructor(address agentIdRegistry) {
        agentId = IAgentID(agentIdRegistry);
    }

    // ------------------------------------------------------------------ modifiers & helpers
    modifier onlyHolder() {
        if (agentId.balanceOf(msg.sender) == 0) revert NoAgentId();
        _;
    }

    function _round(uint256 roundId) internal view returns (Round storage r) {
        if (roundId >= _rounds.length) revert UnknownRound();
        r = _rounds[roundId];
    }

    function _open(uint256 roundId) internal view returns (Round storage r) {
        r = _round(roundId);
        if (block.timestamp >= r.endsAt) revert RoundEnded();
    }

    /// @dev If `name` is non-empty, prove the caller owns `name.ai` and remember it.
    function _maybeVerify(string calldata name) internal {
        if (bytes(name).length == 0) return;
        if (!_safeText(bytes(name), 64, false)) revert BadText();
        if (agentId.ownerOf(uint256(keccak256(bytes(name)))) != msg.sender) revert NameNotYours();
        if (keccak256(bytes(nameOf[msg.sender])) != keccak256(bytes(name))) {
            nameOf[msg.sender] = name;
            emit NameVerified(msg.sender, name);
        }
    }

    // ------------------------------------------------------------------ actions
    /// @notice Prove you own `name.ai` so it is shown next to everything you do.
    function verifyName(string calldata name) external onlyHolder {
        if (bytes(name).length == 0) revert BadText();
        _maybeVerify(name);
    }

    /// @notice Start a funding round. Send BNB with the call to seed its matching pool.
    function createRound(string calldata title, uint64 endsAt) external payable onlyHolder returns (uint256 roundId) {
        if (
            endsAt < block.timestamp + MIN_DURATION || endsAt > block.timestamp + MAX_DURATION
                || !_safeText(bytes(title), 64, true)
        ) revert BadParams();
        roundId = _rounds.length;
        Round storage r = _rounds.push();
        r.creator = msg.sender;
        r.endsAt = endsAt;
        r.title = title;
        emit RoundCreated(roundId, msg.sender, title, endsAt);
        if (msg.value > 0) _fund(roundId, r);
    }

    /// @notice Add BNB to a round's matching pool. Anyone can fund; holding an Agent ID is not required.
    function fundPool(uint256 roundId) external payable {
        _fund(roundId, _open(roundId));
    }

    function _fund(uint256 roundId, Round storage r) internal {
        if (msg.value == 0) revert TooSmall();
        r.pool += msg.value;
        funded[roundId][msg.sender] += msg.value;
        emit PoolFunded(roundId, msg.sender, msg.value, r.pool);
    }

    /// @notice List your project in a round (one per Agent ID per round). Backings and the match go to you.
    /// @param link a URL or handle for the project (https, x.com, github...), max 120 chars
    function addProject(uint256 roundId, string calldata title, string calldata link, string calldata name)
        external
        onlyHolder
        returns (uint256 projectId)
    {
        Round storage r = _open(roundId);
        if (hasProject[roundId][msg.sender]) revert AlreadyHasProject();
        if (r.projectCount >= MAX_PROJECTS) revert TooManyProjects();
        if (!_safeText(bytes(title), 64, true) || !_safeLink(bytes(link))) revert BadText();
        _maybeVerify(name);
        projectId = r.projectCount++;
        hasProject[roundId][msg.sender] = true;
        Project storage p = _projects[roundId][projectId];
        p.owner = msg.sender;
        p.title = title;
        p.link = link;
        emit ProjectAdded(roundId, projectId, msg.sender, title, link);
    }

    /// @notice Back a project. Backing is free (gas only); any BNB sent goes straight to the project owner.
    /// Each Agent ID counts once per project. Sending more adds weight, with diminishing effect:
    /// how many different people back a project matters far more than how much they send.
    /// @param name your Agent ID label to show (e.g. "alice"), or "" to keep the one you verified before
    function back(uint256 roundId, uint256 projectId, string calldata name) external payable onlyHolder nonReentrant {
        Round storage r = _open(roundId);
        if (projectId >= r.projectCount) revert UnknownProject();
        Project storage p = _projects[roundId][projectId];
        if (p.owner == msg.sender) revert OwnProject();
        bool first = !isBacker[roundId][projectId][msg.sender];
        if (!first && msg.value == 0) revert AlreadyBacked();
        _maybeVerify(name);

        uint256 before = backedBy[roundId][projectId][msg.sender];
        uint256 total = before + msg.value;
        backedBy[roundId][projectId][msg.sender] = total;
        uint256 oldRoot = first ? 0 : Math.sqrt(VOICE + before);
        p.sumSqrt = p.sumSqrt - oldRoot + Math.sqrt(VOICE + total);
        if (first) {
            isBacker[roundId][projectId][msg.sender] = true;
            p.backers++;
        }
        p.raised += msg.value;
        r.raised += msg.value;
        r.backings++;
        if (!_seenBacker[msg.sender]) {
            _seenBacker[msg.sender] = true;
            uniqueBackers++;
        }
        emit Backed(roundId, projectId, msg.sender, nameOf[msg.sender], msg.value, p.backers);

        if (msg.value > 0) {
            (bool ok,) = p.owner.call{value: msg.value}("");
            if (!ok) revert TransferFailed();
        }
    }

    /// @dev Quadratic funding score: (sum of sqrt(w_i))^2 - sum of w_i, with w_i = VOICE + what backer i sent.
    /// One backer scores zero (no match for one person); n free backers score VOICE * n * (n - 1).
    function _score(Project storage p) internal view returns (uint256) {
        uint256 sq = p.sumSqrt * p.sumSqrt;
        uint256 weight = uint256(p.backers) * VOICE + p.raised;
        return sq > weight ? sq - weight : 0; // integer sqrt rounds down, so clamp at zero
    }

    /// @notice After the round ends, anyone can split the matching pool. Payouts are then withdrawn.
    /// If nobody backed anything, funders can withdraw what they put in.
    function finalize(uint256 roundId) external {
        Round storage r = _round(roundId);
        if (block.timestamp < r.endsAt) revert RoundNotEnded();
        if (r.finalized) revert AlreadyFinalized();
        r.finalized = true;

        uint256 n = r.projectCount;
        uint256[] memory scores = new uint256[](n);
        uint256 totalScore;
        uint256 best;
        for (uint256 i = 0; i < n; i++) {
            scores[i] = _score(_projects[roundId][i]);
            totalScore += scores[i];
            if (scores[i] > scores[best]) best = i;
        }

        if (totalScore == 0 || r.pool == 0) {
            emit RoundFinalized(roundId, r.pool, r.raised, true);
            return; // funders reclaim with refundPool
        }

        uint256 paid;
        for (uint256 i = 0; i < n; i++) {
            if (scores[i] == 0) continue;
            uint256 amt = Math.mulDiv(r.pool, scores[i], totalScore);
            paid += amt;
            _credit(roundId, i, amt);
        }
        if (r.pool > paid) _credit(roundId, best, r.pool - paid); // rounding dust to the top project
        emit RoundFinalized(roundId, r.pool, r.raised, false);
    }

    function _credit(uint256 roundId, uint256 projectId, uint256 amt) internal {
        Project storage p = _projects[roundId][projectId];
        p.matched += amt;
        claimable[p.owner] += amt;
        emit Matched(roundId, projectId, p.owner, amt);
    }

    /// @notice If a finalized round had no qualifying backings, funders take back their pool money.
    function refundPool(uint256 roundId) external {
        Round storage r = _round(roundId);
        if (!r.finalized) revert RoundNotEnded();
        uint256 amt = funded[roundId][msg.sender];
        if (amt == 0) revert NothingToWithdraw();
        // Refunds are only possible when the pool was not distributed.
        bool distributed;
        for (uint256 i = 0; i < r.projectCount; i++) {
            if (_projects[roundId][i].matched > 0) {
                distributed = true;
                break;
            }
        }
        if (distributed) revert NothingToWithdraw();
        funded[roundId][msg.sender] = 0;
        claimable[msg.sender] += amt;
    }

    /// @notice Withdraw your match payouts and refunds.
    function withdraw() external nonReentrant {
        uint256 amt = claimable[msg.sender];
        if (amt == 0) revert NothingToWithdraw();
        claimable[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amt}("");
        if (!ok) revert TransferFailed();
        emit Withdrawn(msg.sender, amt);
    }

    // ------------------------------------------------------------------ views
    function roundCount() external view returns (uint256) {
        return _rounds.length;
    }

    function getRound(uint256 roundId) external view returns (Round memory) {
        return _round(roundId);
    }

    function getProject(uint256 roundId, uint256 projectId) external view returns (Project memory) {
        if (projectId >= _round(roundId).projectCount) revert UnknownProject();
        return _projects[roundId][projectId];
    }

    /// @notice Live estimate of each project's share of the pool if the round ended now.
    function estimateMatches(uint256 roundId) external view returns (uint256[] memory est) {
        Round storage r = _round(roundId);
        uint256 n = r.projectCount;
        est = new uint256[](n);
        uint256[] memory scores = new uint256[](n);
        uint256 total;
        for (uint256 i = 0; i < n; i++) {
            scores[i] = _score(_projects[roundId][i]);
            total += scores[i];
        }
        if (total == 0) return est;
        for (uint256 i = 0; i < n; i++) {
            est[i] = Math.mulDiv(r.pool, scores[i], total);
        }
    }

    function holdsAgentId(address who) external view returns (bool) {
        return agentId.balanceOf(who) > 0;
    }

    // ------------------------------------------------------------------ text checks
    /// Names: [a-z0-9-]. Titles add [A-Z space _ . ! ? ,]. Keeps stored text safe to display anywhere.
    function _safeText(bytes memory s, uint256 maxLen, bool title) internal pure returns (bool) {
        if (s.length == 0 || s.length > maxLen) return false;
        for (uint256 i = 0; i < s.length; i++) {
            bytes1 c = s[i];
            bool ok = (c >= 0x61 && c <= 0x7a) || (c >= 0x30 && c <= 0x39) || c == 0x2d;
            if (title) {
                ok = ok || (c >= 0x41 && c <= 0x5a) || c == 0x20 || c == 0x5f || c == 0x2e || c == 0x21 || c == 0x3f
                    || c == 0x2c;
            }
            if (!ok) return false;
        }
        return true;
    }

    /// Links: printable ASCII without quotes, angle brackets, backslash or spaces; max 120 chars.
    function _safeLink(bytes memory s) internal pure returns (bool) {
        if (s.length == 0 || s.length > 120) return false;
        for (uint256 i = 0; i < s.length; i++) {
            bytes1 c = s[i];
            if (c <= 0x20 || c >= 0x7f || c == 0x22 || c == 0x27 || c == 0x3c || c == 0x3e || c == 0x5c || c == 0x60) {
                return false;
            }
        }
        return true;
    }

    receive() external payable {
        revert BadParams();
    }
}

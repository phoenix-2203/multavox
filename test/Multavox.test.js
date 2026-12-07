const { expect } = require("chai");
const { ethers, network } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

const FORK = process.env.FORK === "1";
const E = (x) => ethers.parseEther(x);
const HOUR = 3600n;

(FORK ? describe.skip : describe)("Multavox (mock registry)", function () {
  let om, reg, u, outsider, endsAt;

  beforeEach(async () => {
    const s = await ethers.getSigners();
    outsider = s[19];
    u = s.slice(0, 12);
    reg = await (await ethers.getContractFactory("MockAgentID")).deploy();
    for (let i = 0; i < u.length; i++) await reg.mint(u[i].address, `user${i}`);
    om = await (await ethers.getContractFactory("Multavox")).deploy(await reg.getAddress());
    endsAt = BigInt(await time.latest()) + 24n * HOUR;
  });

  async function roundWithTwoProjects(pool = "1") {
    await om.connect(u[0]).createRound("Builders round 1", endsAt, { value: E(pool) });
    await om.connect(u[1]).addProject(0, "Project A", "https://github.com/a/a", "user1");
    await om.connect(u[2]).addProject(0, "Project B", "https://x.com/b", "");
  }

  it("creates a round with a seeded pool, lists projects with verified names", async () => {
    await roundWithTwoProjects();
    const r = await om.getRound(0);
    expect(r.pool).to.equal(E("1"));
    expect(r.projectCount).to.equal(2);
    expect(await om.nameOf(u[1].address)).to.equal("user1");
    await expect(om.connect(u[1]).addProject(0, "Again", "https://a", "")).to.be.revertedWithCustomError(om, "AlreadyHasProject");
  });

  it("gates every holder action on Agent ID and verifies names", async () => {
    await expect(om.connect(outsider).createRound("x", endsAt)).to.be.revertedWithCustomError(om, "NoAgentId");
    await roundWithTwoProjects();
    await expect(om.connect(outsider).back(0, 0, "", { value: E("0.01") })).to.be.revertedWithCustomError(om, "NoAgentId");
    await expect(om.connect(u[3]).back(0, 0, "user4", { value: E("0.01") })).to.be.revertedWithCustomError(om, "NameNotYours");
    await expect(om.connect(u[3]).verifyName("User3")).to.be.revertedWithCustomError(om, "BadText");
    await expect(om.connect(u[3]).verifyName("user3")).to.emit(om, "NameVerified").withArgs(u[3].address, "user3");
    // anyone may fund the pool
    await expect(om.connect(outsider).fundPool(0, { value: E("0.5") })).to.emit(om, "PoolFunded");
  });

  it("rejects unsafe text, bad durations, own-project and repeat free backings", async () => {
    await expect(om.connect(u[0]).createRound("<script>", endsAt)).to.be.revertedWithCustomError(om, "BadParams");
    const now = BigInt(await time.latest());
    await expect(om.connect(u[0]).createRound("Short", now + 60n)).to.be.revertedWithCustomError(om, "BadParams");
    await roundWithTwoProjects();
    await expect(om.connect(u[3]).addProject(0, "P", "https://a\"onload", "")).to.be.revertedWithCustomError(om, "BadText");
    await expect(om.connect(u[1]).back(0, 0, "", { value: E("0.01") })).to.be.revertedWithCustomError(om, "OwnProject");
    await expect(om.connect(u[3]).back(0, 0, "", { value: 0n })).to.emit(om, "Backed"); // free backing
    await expect(om.connect(u[3]).back(0, 0, "", { value: 0n })).to.be.revertedWithCustomError(om, "AlreadyBacked");
    await expect(om.connect(u[3]).back(0, 0, "", { value: 1000n })).to.not.be.reverted; // adding BNB later is fine
    await expect(om.connect(u[3]).back(0, 5, "", { value: E("0.01") })).to.be.revertedWithCustomError(om, "UnknownProject");
  });

  it("forwards backings straight to the project owner and counts distinct backers", async () => {
    await roundWithTwoProjects();
    const before = await ethers.provider.getBalance(u[1].address);
    await expect(om.connect(u[3]).back(0, 0, "user3", { value: E("0.01") }))
      .to.emit(om, "Backed")
      .withArgs(0, 0, u[3].address, "user3", E("0.01"), 1);
    await om.connect(u[3]).back(0, 0, "", { value: E("0.01") }); // same person again
    await om.connect(u[4]).back(0, 0, "", { value: E("0.01") });
    expect(await ethers.provider.getBalance(u[1].address)).to.equal(before + E("0.03"));
    expect(await ethers.provider.getBalance(await om.getAddress())).to.equal(E("1")); // only the pool is held
    const p = await om.getProject(0, 0);
    expect(p.backers).to.equal(2);
    expect(p.raised).to.equal(E("0.03"));
    expect(await om.uniqueBackers()).to.equal(2n);
  });

  it("matches by number of people, not money: 4 small backers beat 1 big one", async () => {
    await roundWithTwoProjects("1");
    for (let i = 3; i < 7; i++) await om.connect(u[i]).back(0, 0, "", { value: E("0.01") }); // A: 4 people x 0.01
    await om.connect(u[7]).back(0, 1, "", { value: E("0.04") }); // B: 1 person x 0.04
    const est = await om.estimateMatches(0);
    expect(est[0]).to.equal(E("1"));
    expect(est[1]).to.equal(0n);

    await expect(om.finalize(0)).to.be.revertedWithCustomError(om, "RoundNotEnded");
    await expect(om.connect(u[8]).back(0, 0, "", { value: E("0.01") })).to.not.be.reverted;
    await time.increaseTo(endsAt);
    await expect(om.connect(u[9]).back(0, 0, "", { value: E("0.01") })).to.be.revertedWithCustomError(om, "RoundEnded");
    await expect(om.connect(outsider).finalize(0)).to.emit(om, "RoundFinalized"); // anyone can finalize
    await expect(om.finalize(0)).to.be.revertedWithCustomError(om, "AlreadyFinalized");

    expect(await om.claimable(u[1].address)).to.equal(E("1"));
    const bal = await ethers.provider.getBalance(u[1].address);
    const tx = await (await om.connect(u[1]).withdraw()).wait();
    expect(await ethers.provider.getBalance(u[1].address)).to.equal(bal + E("1") - tx.gasUsed * tx.gasPrice);
    expect(await ethers.provider.getBalance(await om.getAddress())).to.equal(0n);
    await expect(om.connect(u[1]).withdraw()).to.be.revertedWithCustomError(om, "NothingToWithdraw");
  });

  it("splits the pool in proportion to quadratic scores and pays out every wei", async () => {
    await roundWithTwoProjects("0.003");
    for (let i = 3; i < 6; i++) await om.connect(u[i]).back(0, 0, "", { value: E("0.01") }); // A: 3 people
    for (let i = 6; i < 8; i++) await om.connect(u[i]).back(0, 1, "", { value: E("0.01") }); // B: 2 people
    // scores: A = (3s)^2 - 3c = 6c ; B = (2s)^2 - 2c = 2c  => 3:1
    await time.increaseTo(endsAt);
    await om.finalize(0);
    const a = await om.claimable(u[1].address);
    const b = await om.claimable(u[2].address);
    expect(a + b).to.equal(E("0.003"));
    expect(a).to.be.closeTo(E("0.00225"), 10n ** 9n); // integer square roots: tiny rounding
    expect(b).to.be.closeTo(E("0.00075"), 10n ** 9n);
  });

  it("free backings count: 5 people with no BNB beat 2 people with a little", async () => {
    await roundWithTwoProjects("0.006");
    const before = await ethers.provider.getBalance(u[1].address);
    for (let i = 3; i < 8; i++) await om.connect(u[i]).back(0, 0, "", { value: 0n }); // A: 5 free
    for (let i = 8; i < 10; i++) await om.connect(u[i]).back(0, 1, "", { value: E("0.001") }); // B: 2 x 0.001
    expect(await ethers.provider.getBalance(u[1].address)).to.equal(before); // free = nothing forwarded
    // weights: A = VOICE each -> score 20*VOICE ; B = 2*VOICE each -> score 2*(2*VOICE) = 4*VOICE  => 5:1
    await time.increaseTo(endsAt);
    await om.finalize(0);
    expect(await om.claimable(u[1].address)).to.be.closeTo(E("0.005"), 10n ** 9n);
    expect(await om.claimable(u[2].address)).to.be.closeTo(E("0.001"), 10n ** 9n);
    expect((await om.getProject(0, 0)).raised).to.equal(0n);
    expect((await om.getProject(0, 0)).backers).to.equal(5);
  });

  it("refunds funders when nobody qualified for a match", async () => {
    await roundWithTwoProjects("0.5");
    await om.connect(outsider).fundPool(0, { value: E("0.2") });
    await om.connect(u[3]).back(0, 0, "", { value: E("0.01") }); // single backer => score 0
    await time.increaseTo(endsAt);
    await expect(om.connect(u[0]).refundPool(0)).to.be.revertedWithCustomError(om, "RoundNotEnded");
    await om.finalize(0);
    await om.connect(u[0]).refundPool(0);
    await om.connect(outsider).refundPool(0);
    expect(await om.claimable(u[0].address)).to.equal(E("0.5"));
    expect(await om.claimable(outsider.address)).to.equal(E("0.2"));
    await expect(om.connect(u[0]).refundPool(0)).to.be.revertedWithCustomError(om, "NothingToWithdraw");
    await om.connect(u[0]).withdraw();
    await om.connect(outsider).withdraw();
    expect(await ethers.provider.getBalance(await om.getAddress())).to.equal(0n);
  });

  it("does not refund when the pool was paid out", async () => {
    await roundWithTwoProjects("0.1");
    for (let i = 3; i < 5; i++) await om.connect(u[i]).back(0, 0, "", { value: E("0.01") });
    await time.increaseTo(endsAt);
    await om.finalize(0);
    await expect(om.connect(u[0]).refundPool(0)).to.be.revertedWithCustomError(om, "NothingToWithdraw");
  });

  it("rejects plain BNB transfers and has no owner", async () => {
    await expect(u[0].sendTransaction({ to: await om.getAddress(), value: 1n })).to.be.reverted;
    expect(om.owner).to.equal(undefined);
  });
});

(FORK ? describe : describe.skip)("Multavox on a BNB Chain mainnet fork (real Agent ID registry)", function () {
  this.timeout(120000);
  const REGISTRY = "0x60b9262456de011f7d15a54cdd8c48baaa8b022f";
  const A = "0x4Fbb7839AE388f166E92B736BC7C8f1A45d8713E"; // kontoru.ai (public)
  const B = "0xA94Bad44163cbCd0E7aB5619511E54fce59469be"; // anjip.ai (public)

  async function as(addr) {
    await network.provider.request({ method: "hardhat_impersonateAccount", params: [addr] });
    await network.provider.send("hardhat_setBalance", [addr, "0x8AC7230489E80000"]);
    return ethers.getSigner(addr);
  }

  it("runs a round with real Agent ID holders and verified names", async () => {
    const om = await (await ethers.getContractFactory("Multavox")).deploy(REGISTRY);
    const a = await as(A);
    const b = await as(B);
    const endsAt = BigInt(await time.latest()) + 2n * HOUR;
    await om.connect(a).createRound("Fork test", endsAt, { value: E("0.001") });
    await expect(om.connect(a).addProject(0, "Kontoru tools", "https://github.com", "anjip")).to.be.revertedWithCustomError(om, "NameNotYours");
    await om.connect(a).addProject(0, "Kontoru tools", "https://github.com", "kontoru");
    await expect(om.connect(b).back(0, 0, "anjip"))
      .to.emit(om, "Backed")
      .withArgs(0, 0, B, "anjip", 0n, 1); // free backing
    const [rando] = await ethers.getSigners();
    await expect(om.connect(rando).back(0, 0, "")).to.be.revertedWithCustomError(om, "NoAgentId");
  });
});

import { ethers } from "hardhat";

async function main() {
  console.log("=== WorldCupBetting Statistics ===\n");

  const WORLD_CUP_BETTING_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const REPUTATION_SYSTEM_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = WorldCupBetting.attach(WORLD_CUP_BETTING_ADDRESS);

  const ReputationSystem = await ethers.getContractFactory("ReputationSystem");
  const reputationSystem = ReputationSystem.attach(REPUTATION_SYSTEM_ADDRESS);

  const [owner, oracle, bettor1, bettor2, bettor3] = await ethers.getSigners();

  console.log(" Global Statistics:");
  const marketCount = await worldCupBetting.marketCount();
  const betCount = await worldCupBetting.betCount();
  const platformFee = await worldCupBetting.PLATFORM_FEE();
  console.log(`Total Markets: ${marketCount}`);
  console.log(`Total Bets: ${betCount}`);
  console.log(`Platform Fee: ${platformFee}%`);
  console.log();

  console.log("Markets:");
  for (let i = 1; i <= Number(marketCount); i++) {
    const market = await worldCupBetting.getMarket(i);
    console.log(`\nMarket #${i}:`);
    console.log(`  Question: ${market.question}`);
    console.log(`  Status: ${["Open", "Closed", "Resolved", "Cancelled"][market.status]}`);
    console.log(`  Total Volume: ${ethers.formatEther(market.totalVolume)} ETH`);
    console.log(`  Outcomes: ${market.outcomes.join(", ")}`);
    
    if (market.status === 2) {
      console.log(`  Winner: ${market.outcomes[Number(market.winningOutcome)]}`);
    }

    const totalPool = await worldCupBetting.getTotalPool(i);
    if (totalPool > 0n) {
      console.log(`  Probabilities:`);
      for (let j = 0; j < market.outcomes.length; j++) {
        const price = await worldCupBetting.getPrice(i, j);
        console.log(`    ${market.outcomes[j]}: ${price}%`);
      }
    }

    const marketBets = await worldCupBetting.getMarketBets(i);
    console.log(`  Total Bets: ${marketBets.length}`);
  }
  console.log();

  console.log("User Reputation:");
  const users = [
    { name: "Bettor 1", address: bettor1.address },
    { name: "Bettor 2", address: bettor2.address },
    { name: "Bettor 3", address: bettor3.address },
  ];

  for (const user of users) {
    const stats = await reputationSystem.getStats(user.address);
    const userBets = await worldCupBetting.getUserBets(user.address);
    
    console.log(`\n${user.name} (${user.address}):`);
    console.log(`  Reputation: ${stats.rep}`);
    console.log(`  Total Bets: ${stats.total}`);
    console.log(`  Correct Bets: ${stats.correct}`);
    console.log(`  Accuracy: ${stats.accuracy}%`);
    console.log(`  Active Bets: ${userBets.length}`);
  }
  console.log();

  console.log("Platform Fees:");
  const ethFees = await worldCupBetting.getAvailableFees(ethers.ZeroAddress);
  console.log(`Available ETH fees: ${ethers.formatEther(ethFees)} ETH`);
  console.log();

  console.log("Contract Balance:");
  const contractBalance = await ethers.provider.getBalance(WORLD_CUP_BETTING_ADDRESS);
  console.log(`WorldCupBetting: ${ethers.formatEther(contractBalance)} ETH`);
  console.log();

  console.log("Statistics retrieved successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

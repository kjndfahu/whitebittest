import { ethers } from "hardhat";

async function main() {
  console.log("=== Creating Market and Placing Bet ===\n");

  const WORLD_CUP_BETTING_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const REPUTATION_SYSTEM_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  const [owner, oracle, bettor1, bettor2, bettor3] = await ethers.getSigners();

  console.log("👤 Owner:", owner.address);
  console.log("🔮 Oracle:", oracle.address);
  console.log("🎲 Bettor 1:", bettor1.address);
  console.log("🎲 Bettor 2:", bettor2.address);
  console.log("🎲 Bettor 3:", bettor3.address);
  console.log();

  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = WorldCupBetting.attach(WORLD_CUP_BETTING_ADDRESS);

  console.log("Creating market: World Cup 2026 Final - Who will win?");
  
  const resolutionTime = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  
  const tx = await worldCupBetting.createMarket(
    "World Cup 2026 Final: Who will win?",
    "Predict the winner of the World Cup 2026 Final match",
    ["Brazil", "Argentina", "France"],
    resolutionTime,
    oracle.address,
    ethers.ZeroAddress 
  );
  
  await tx.wait();
  const marketId = await worldCupBetting.marketCount();
  console.log("Market created with ID:", marketId.toString());
  console.log();

  console.log("Placing bets...\n");

  const bet1Amount = ethers.parseEther("1.0");
  console.log(`Bettor 1 betting ${ethers.formatEther(bet1Amount)} ETH on Brazil`);
  const bet1Tx = await worldCupBetting.connect(bettor1).placeBet(
    marketId,
    0,
    bet1Amount,
    0, 
    { value: bet1Amount }
  );
  await bet1Tx.wait();
  const bet1Id = await worldCupBetting.betCount();
  console.log("Bet placed! Bet ID:", bet1Id.toString());


  const bet2Amount = ethers.parseEther("2.0");
  console.log(`Bettor 2 betting ${ethers.formatEther(bet2Amount)} ETH on Argentina`);
  const bet2Tx = await worldCupBetting.connect(bettor2).placeBet(
    marketId,
    1, 
    bet2Amount,
    0,
    { value: bet2Amount }
  );
  await bet2Tx.wait();
  const bet2Id = await worldCupBetting.betCount();
  console.log("Bet placed! Bet ID:", bet2Id.toString());

  const bet3Amount = ethers.parseEther("1.5");
  console.log(`Bettor 3 betting ${ethers.formatEther(bet3Amount)} ETH on France`);
  const bet3Tx = await worldCupBetting.connect(bettor3).placeBet(
    marketId,
    2,
    bet3Amount,
    0,
    { value: bet3Amount }
  );
  await bet3Tx.wait();
  const bet3Id = await worldCupBetting.betCount();
  console.log("Bet placed! Bet ID:", bet3Id.toString());
  console.log();

  console.log("Market Information:");
  const market = await worldCupBetting.getMarket(marketId);
  console.log("Question:", market.question);
  console.log("Status:", ["Open", "Closed", "Resolved", "Cancelled"][market.status]);
  console.log("Total Volume:", ethers.formatEther(market.totalVolume), "ETH");
  console.log("Outcomes:", market.outcomes.join(", "));
  console.log();

  console.log("Outcome Pools:");
  const totalPool = await worldCupBetting.getTotalPool(marketId);
  console.log("Total Pool:", ethers.formatEther(totalPool), "ETH");
  
  for (let i = 0; i < market.outcomes.length; i++) {
    const price = await worldCupBetting.getPrice(marketId, i);
    console.log(`  ${market.outcomes[i]}: ${price}% probability`);
  }
  console.log();

  console.log("User Bets:");
  const bettor1Bets = await worldCupBetting.getUserBets(bettor1.address);
  console.log(`Bettor 1 has ${bettor1Bets.length} bet(s):`, bettor1Bets.map(b => b.toString()).join(", "));
  
  const bettor2Bets = await worldCupBetting.getUserBets(bettor2.address);
  console.log(`Bettor 2 has ${bettor2Bets.length} bet(s):`, bettor2Bets.map(b => b.toString()).join(", "));
  
  const bettor3Bets = await worldCupBetting.getUserBets(bettor3.address);
  console.log(`Bettor 3 has ${bettor3Bets.length} bet(s):`, bettor3Bets.map(b => b.toString()).join(", "));
  console.log();

  console.log("All bets placed successfully!");
  console.log("\n Summary:");
  console.log(`Market ID: ${marketId}`);
  console.log(`Total Bets: ${await worldCupBetting.betCount()}`);
  console.log(`Total Pool: ${ethers.formatEther(totalPool)} ETH`);
  console.log(`Resolution Time: ${new Date(resolutionTime * 1000).toLocaleString()}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

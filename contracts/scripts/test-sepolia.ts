import { ethers } from "hardhat";

async function main() {
  console.log("🧪 Testing WorldCupBetting on Sepolia Testnet\n");

  // Deployed contract addresses
  const REPUTATION_ADDRESS = "0x79658a20792F82FB0b619163DB184AfD1647C583";
  const WORLDCUP_ADDRESS = "0x7dC3C056cCA098C2F4ccdAE2DDC7e1F5ca061883";
  const USDC_ADDRESS = "0x889288fd682B09ACb0F37a953321B12157425e2b";

  const [deployer] = await ethers.getSigners();
  console.log("👤 Testing with account:", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH");
  console.log();

  // Connect to contracts
  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = WorldCupBetting.attach(WORLDCUP_ADDRESS);

  const ReputationSystem = await ethers.getContractFactory("ReputationSystem");
  const reputationSystem = ReputationSystem.attach(REPUTATION_ADDRESS);

  // Test 1: Check contract state
  console.log("📊 Test 1: Checking contract state...");
  const marketCount = await worldCupBetting.marketCount();
  const betCount = await worldCupBetting.betCount();
  const platformFee = await worldCupBetting.PLATFORM_FEE();
  console.log("✅ Market count:", marketCount.toString());
  console.log("✅ Bet count:", betCount.toString());
  console.log("✅ Platform fee:", platformFee.toString() + "%");
  console.log();

  // Test 2: Create a market
  console.log("📝 Test 2: Creating a market...");
  const resolutionTime = Math.floor(Date.now() / 1000) + 7 * 24 * 3600; // 7 days
  
  console.log("Creating market: 'World Cup 2026: Will Brazil win the final?'");
  const createTx = await worldCupBetting.createMarket(
    "World Cup 2026: Will Brazil win the final?",
    "YES if Brazil wins the World Cup 2026 final match, NO otherwise",
    ["YES", "NO"],
    resolutionTime,
    deployer.address, // deployer as oracle
    ethers.ZeroAddress // ETH as collateral
  );
  
  console.log("⏳ Waiting for transaction confirmation...");
  const createReceipt = await createTx.wait();
  console.log("✅ Transaction confirmed!");
  console.log("   Tx hash:", createReceipt?.hash);
  console.log("   Block:", createReceipt?.blockNumber);
  
  const newMarketId = await worldCupBetting.marketCount();
  console.log("✅ Market created with ID:", newMarketId.toString());
  console.log();

  // Test 3: Get market details
  console.log("📋 Test 3: Getting market details...");
  const market = await worldCupBetting.getMarket(newMarketId);
  console.log("✅ Market details:");
  console.log("   Question:", market.question);
  console.log("   Status:", ["Open", "Closed", "Resolved", "Cancelled"][market.status]);
  console.log("   Outcomes:", market.outcomes.join(", "));
  console.log("   Resolution time:", new Date(Number(market.resolutionTime) * 1000).toLocaleString());
  console.log("   Total volume:", ethers.formatEther(market.totalVolume), "ETH");
  console.log();

  // Test 4: Place a bet
  console.log("💰 Test 4: Placing a bet...");
  const betAmount = ethers.parseEther("0.01"); // 0.01 ETH
  console.log(`Betting ${ethers.formatEther(betAmount)} ETH on YES`);
  
  const betTx = await worldCupBetting.placeBet(
    newMarketId,
    0, // YES
    betAmount,
    0, // minShares
    { value: betAmount }
  );
  
  console.log("⏳ Waiting for transaction confirmation...");
  const betReceipt = await betTx.wait();
  console.log("✅ Bet placed!");
  console.log("   Tx hash:", betReceipt?.hash);
  console.log("   Block:", betReceipt?.blockNumber);
  
  const newBetId = await worldCupBetting.betCount();
  console.log("✅ Bet ID:", newBetId.toString());
  console.log();

  // Test 5: Check updated market state
  console.log("📊 Test 5: Checking updated market state...");
  const updatedMarket = await worldCupBetting.getMarket(newMarketId);
  console.log("✅ Total volume:", ethers.formatEther(updatedMarket.totalVolume), "ETH");
  
  const totalPool = await worldCupBetting.getTotalPool(newMarketId);
  console.log("✅ Total pool:", ethers.formatEther(totalPool), "ETH");
  
  for (let i = 0; i < updatedMarket.outcomes.length; i++) {
    const price = await worldCupBetting.getPrice(newMarketId, i);
    console.log(`   ${updatedMarket.outcomes[i]}: ${price}% probability`);
  }
  console.log();

  // Test 6: Check user bets
  console.log("📋 Test 6: Checking user bets...");
  const userBets = await worldCupBetting.getUserBets(deployer.address);
  console.log("✅ User has", userBets.length, "bet(s)");
  console.log("   Bet IDs:", userBets.map(b => b.toString()).join(", "));
  console.log();

  // Test 7: Check reputation
  console.log("⭐ Test 7: Checking reputation...");
  const reputation = await reputationSystem.getReputation(deployer.address);
  const stats = await reputationSystem.getStats(deployer.address);
  console.log("✅ Reputation:", reputation.toString());
  console.log("✅ Total bets:", stats.total.toString());
  console.log("✅ Correct bets:", stats.correct.toString());
  console.log("✅ Accuracy:", stats.accuracy.toString() + "%");
  console.log();

  // Test 8: List position for sale
  console.log("🏷️  Test 8: Listing position for sale...");
  const listPrice = ethers.parseEther("0.012"); // 0.012 ETH (20% premium)
  
  const listTx = await worldCupBetting.listPosition(newBetId, listPrice);
  console.log("⏳ Waiting for transaction confirmation...");
  const listReceipt = await listTx.wait();
  console.log("✅ Position listed for sale!");
  console.log("   Price:", ethers.formatEther(listPrice), "ETH");
  console.log("   Tx hash:", listReceipt?.hash);
  console.log();

  // Test 9: Cancel listing
  console.log("❌ Test 9: Canceling listing...");
  const cancelTx = await worldCupBetting.cancelListing(newBetId);
  console.log("⏳ Waiting for transaction confirmation...");
  const cancelReceipt = await cancelTx.wait();
  console.log("✅ Listing canceled!");
  console.log("   Tx hash:", cancelReceipt?.hash);
  console.log();

  // Summary
  console.log("═══════════════════════════════════════════════════════════");
  console.log("✅ ALL TESTS PASSED!");
  console.log("═══════════════════════════════════════════════════════════");
  console.log();
  console.log("📊 Final Statistics:");
  console.log("   Total Markets:", (await worldCupBetting.marketCount()).toString());
  console.log("   Total Bets:", (await worldCupBetting.betCount()).toString());
  console.log("   Contract Balance:", ethers.formatEther(await ethers.provider.getBalance(WORLDCUP_ADDRESS)), "ETH");
  console.log();
  console.log("🔗 View on Etherscan:");
  console.log("   Market creation:", `https://sepolia.etherscan.io/tx/${createReceipt?.hash}`);
  console.log("   Bet placement:", `https://sepolia.etherscan.io/tx/${betReceipt?.hash}`);
  console.log("   Contract:", `https://sepolia.etherscan.io/address/${WORLDCUP_ADDRESS}`);
  console.log();
  console.log("═══════════════════════════════════════════════════════════");
}

main().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});

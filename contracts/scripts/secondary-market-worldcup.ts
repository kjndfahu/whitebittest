import { ethers } from "hardhat";

async function main() {
  console.log("=== Secondary Market Demo ===\n");

  const WORLD_CUP_BETTING_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

  const [owner, oracle, seller, buyer] = await ethers.getSigners();

  console.log("Seller:", seller.address);
  console.log("Buyer:", buyer.address);
  console.log();

  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = WorldCupBetting.attach(WORLD_CUP_BETTING_ADDRESS);


  console.log("Creating new market...");
  const resolutionTime = Math.floor(Date.now() / 1000) + 30 * 24 * 3600;
  
  const createTx = await worldCupBetting.createMarket(
    "World Cup 2026: Will Brazil reach the semifinals?",
    "YES if Brazil reaches the semifinals, NO otherwise",
    ["YES", "NO"],
    resolutionTime,
    oracle.address,
    ethers.ZeroAddress
  );
  await createTx.wait();
  
  const marketId = await worldCupBetting.marketCount();
  console.log("Market created with ID:", marketId.toString());
  console.log();

  console.log("Seller placing bet...");
  const betAmount = ethers.parseEther("3.0");
  const betTx = await worldCupBetting.connect(seller).placeBet(
    marketId,
    0,
    betAmount,
    0,
    { value: betAmount }
  );
  await betTx.wait();
  
  const betId = await worldCupBetting.betCount();
  console.log(`Seller bet ${ethers.formatEther(betAmount)} ETH on YES`);
  console.log("Bet ID:", betId.toString());
  console.log();

  const sellerBets = await worldCupBetting.getUserBets(seller.address);
  console.log("Seller's bets:", sellerBets.map(b => b.toString()).join(", "));
  console.log();

  console.log("Seller listing position for sale...");
  const listPrice = ethers.parseEther("3.5");
  const listTx = await worldCupBetting.connect(seller).listPosition(betId, listPrice);
  await listTx.wait();
  console.log(`Position listed for ${ethers.formatEther(listPrice)} ETH`);
  console.log();

  console.log("Balances before purchase:");
  const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
  const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);
  console.log(`Seller: ${ethers.formatEther(sellerBalanceBefore)} ETH`);
  console.log(`Buyer: ${ethers.formatEther(buyerBalanceBefore)} ETH`);
  console.log();

  console.log("Buyer purchasing position...");
  const buyTx = await worldCupBetting.connect(buyer).buyPosition(betId, {
    value: listPrice
  });
  const buyReceipt = await buyTx.wait();
  console.log("Position purchased!");
  console.log();

  console.log("Balances after purchase:");
  const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
  const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
  console.log(`Seller: ${ethers.formatEther(sellerBalanceAfter)} ETH`);
  console.log(`Buyer: ${ethers.formatEther(buyerBalanceAfter)} ETH`);
  console.log();

  const sellerProfit = sellerBalanceAfter - sellerBalanceBefore;
  const buyerCost = buyerBalanceBefore - buyerBalanceAfter - (buyReceipt?.fee || 0n);
  console.log("Seller profit:", ethers.formatEther(sellerProfit), "ETH");
  console.log("Buyer cost:", ethers.formatEther(buyerCost), "ETH");
  console.log();

  console.log("Verifying ownership transfer...");
  const sellerBetsAfter = await worldCupBetting.getUserBets(seller.address);
  const buyerBetsAfter = await worldCupBetting.getUserBets(buyer.address);
  console.log("Seller's bets:", sellerBetsAfter.map(b => b.toString()).join(", ") || "None");
  console.log("Buyer's bets:", buyerBetsAfter.map(b => b.toString()).join(", "));
  console.log();

  console.log("Secondary market transaction completed successfully!");
  console.log("\n Summary:");
  console.log(`Original bet: ${ethers.formatEther(betAmount)} ETH`);
  console.log(`Sale price: ${ethers.formatEther(listPrice)} ETH`);
  console.log(`Seller profit: ${ethers.formatEther(sellerProfit)} ETH`);
  console.log(`New owner: ${buyer.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

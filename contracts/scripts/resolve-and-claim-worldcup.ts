import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

async function main() {
  console.log("=== Resolving Market and Claiming Winnings ===\n");

  const WORLD_CUP_BETTING_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

  const [owner, oracle, bettor1, bettor2, bettor3] = await ethers.getSigners();

  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = WorldCupBetting.attach(WORLD_CUP_BETTING_ADDRESS);

  const marketId = 1;

  const market = await worldCupBetting.getMarket(marketId);
  console.log("Market:", market.question);
  console.log("Current Status:", ["Open", "Closed", "Resolved", "Cancelled"][market.status]);
  console.log("Total Pool:", ethers.formatEther(market.totalVolume), "ETH");
  console.log();

  console.log("Fast forwarding time to resolution...");
  await time.increaseTo(market.resolutionTime + 1n);
  console.log("Time advanced past resolution time");
  console.log();

  console.log("Oracle resolving market...");
  console.log("Winner: Argentina (outcome index 1)");
  const resolveTx = await worldCupBetting.connect(oracle).resolveMarket(marketId, 1);
  await resolveTx.wait();
  console.log("Market resolved!");
  console.log();

  console.log("Balances before claiming:");
  const bettor1BalanceBefore = await ethers.provider.getBalance(bettor1.address);
  const bettor2BalanceBefore = await ethers.provider.getBalance(bettor2.address);
  const bettor3BalanceBefore = await ethers.provider.getBalance(bettor3.address);
  console.log(`Bettor 1 (Brazil): ${ethers.formatEther(bettor1BalanceBefore)} ETH`);
  console.log(`Bettor 2 (Argentina): ${ethers.formatEther(bettor2BalanceBefore)} ETH`);
  console.log(`Bettor 3 (France): ${ethers.formatEther(bettor3BalanceBefore)} ETH`);
  console.log();

  console.log("Claiming winnings...\n");

  console.log("Bettor 1 claiming (lost bet)...");
  const claim1Tx = await worldCupBetting.connect(bettor1).claimWinnings(1);
  const claim1Receipt = await claim1Tx.wait();
  console.log("Claim processed (no payout for losing bet)");

  console.log("Bettor 2 claiming (winning bet)...");
  const claim2Tx = await worldCupBetting.connect(bettor2).claimWinnings(2);
  const claim2Receipt = await claim2Tx.wait();
  console.log("Winnings claimed!");

  console.log("Bettor 3 claiming (lost bet)...");
  const claim3Tx = await worldCupBetting.connect(bettor3).claimWinnings(3);
  const claim3Receipt = await claim3Tx.wait();
  console.log("Claim processed (no payout for losing bet)");
  console.log();

  console.log("Balances after claiming:");
  const bettor1BalanceAfter = await ethers.provider.getBalance(bettor1.address);
  const bettor2BalanceAfter = await ethers.provider.getBalance(bettor2.address);
  const bettor3BalanceAfter = await ethers.provider.getBalance(bettor3.address);
  console.log(`Bettor 1 (Brazil): ${ethers.formatEther(bettor1BalanceAfter)} ETH`);
  console.log(`Bettor 2 (Argentina): ${ethers.formatEther(bettor2BalanceAfter)} ETH`);
  console.log(`Bettor 3 (France): ${ethers.formatEther(bettor3BalanceAfter)} ETH`);
  console.log();

  const bettor2Profit = bettor2BalanceAfter - bettor2BalanceBefore + 
    (claim2Receipt?.fee || 0n);
  console.log("Bettor 2 Profit (after 2% fee):", ethers.formatEther(bettor2Profit), "ETH");
  console.log();

  const fees = await worldCupBetting.getAvailableFees(ethers.ZeroAddress);
  console.log("Platform fees collected:", ethers.formatEther(fees), "ETH");
  console.log();

  console.log("Owner withdrawing fees...");
  const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
  const withdrawTx = await worldCupBetting.connect(owner).withdrawFees(ethers.ZeroAddress);
  const withdrawReceipt = await withdrawTx.wait();
  const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
  const ownerProfit = ownerBalanceAfter - ownerBalanceBefore + (withdrawReceipt?.fee || 0n);
  console.log("Fees withdrawn:", ethers.formatEther(ownerProfit), "ETH");
  console.log();

  console.log("All operations completed successfully!");
  console.log("\n Final Summary:");
  console.log(`Market: ${market.question}`);
  console.log(`Winner: Argentina`);
  console.log(`Total Pool: ${ethers.formatEther(market.totalVolume)} ETH`);
  console.log(`Winner Payout: ${ethers.formatEther(bettor2Profit)} ETH (after 2% fee)`);
  console.log(`Platform Fee: ${ethers.formatEther(fees)} ETH`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { ethers } from "hardhat";

async function main() {
  console.log("Deploying WorldCupBetting contracts...");

  const ReputationSystem = await ethers.getContractFactory("ReputationSystem");
  const reputationSystem = await ReputationSystem.deploy();
  await reputationSystem.waitForDeployment();
  const repAddress = await reputationSystem.getAddress();
  console.log("ReputationSystem deployed to:", repAddress);

  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = await WorldCupBetting.deploy(repAddress);
  await worldCupBetting.waitForDeployment();
  const bettingAddress = await worldCupBetting.getAddress();
  console.log("WorldCupBetting deployed to:", bettingAddress);

  await reputationSystem.setPredictionMarket(bettingAddress);
  console.log("Connected ReputationSystem to WorldCupBetting");

  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("Mock USDC", "USDC");
  await usdc.waitForDeployment();
  const usdcAddress = await usdc.getAddress();
  console.log("Mock USDC deployed to:", usdcAddress);

  console.log("\n=== DEPLOYMENT SUMMARY ===");
  console.log("ReputationSystem:", repAddress);
  console.log("WorldCupBetting:", bettingAddress);
  console.log("Mock USDC:", usdcAddress);

  console.log("\n=== ENVIRONMENT VARIABLES ===");
  console.log("NEXT_PUBLIC_WORLD_CUP_BETTING_ADDRESS=" + bettingAddress);
  console.log("NEXT_PUBLIC_REPUTATION_SYSTEM_ADDRESS=" + repAddress);
  console.log("NEXT_PUBLIC_MOCK_USDC_ADDRESS=" + usdcAddress);

  console.log("\n=== VERIFICATION ===");
  const marketCount = await worldCupBetting.marketCount();
  const betCount = await worldCupBetting.betCount();
  console.log("Market count:", marketCount.toString());
  console.log("Bet count:", betCount.toString());
  console.log("Platform fee:", (await worldCupBetting.PLATFORM_FEE()).toString() + "%");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

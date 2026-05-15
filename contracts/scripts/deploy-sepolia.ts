import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("Deploying WorldCupBetting to Sepolia Testnet...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");
  
  if (balance < ethers.parseEther("0.05")) {
    console.log("\n WARNING: Low balance! You need at least 0.05 ETH for deployment.");
    console.log("Get free Sepolia ETH from: https://sepoliafaucet.com/");
    return;
  }
  console.log();

  console.log("Deploying ReputationSystem...");
  const ReputationSystem = await ethers.getContractFactory("ReputationSystem");
  const reputationSystem = await ReputationSystem.deploy();
  await reputationSystem.waitForDeployment();
  const repAddress = await reputationSystem.getAddress();
  console.log("ReputationSystem deployed to:", repAddress);
  console.log("   Transaction:", reputationSystem.deploymentTransaction()?.hash);
  console.log();

  console.log("Waiting for confirmations...");
  await reputationSystem.deploymentTransaction()?.wait(3);
  console.log("Confirmed!");
  console.log();

  console.log("Deploying WorldCupBetting...");
  const WorldCupBetting = await ethers.getContractFactory("WorldCupBetting");
  const worldCupBetting = await WorldCupBetting.deploy(repAddress);
  await worldCupBetting.waitForDeployment();
  const bettingAddress = await worldCupBetting.getAddress();
  console.log("WorldCupBetting deployed to:", bettingAddress);
  console.log("   Transaction:", worldCupBetting.deploymentTransaction()?.hash);
  console.log();

  console.log("Waiting for confirmations...");
  await worldCupBetting.deploymentTransaction()?.wait(3);
  console.log("Confirmed!");
  console.log();

  console.log("Connecting contracts...");
  const connectTx = await reputationSystem.setPredictionMarket(bettingAddress);
  await connectTx.wait(2);
  console.log("Contracts connected!");
  console.log();

  console.log("Deploying Mock USDC...");
  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const usdc = await MockERC20.deploy("Mock USDC", "USDC");
  await usdc.waitForDeployment();
  const usdcAddress = await usdc.getAddress();
  console.log("Mock USDC deployed to:", usdcAddress);
  console.log("   Transaction:", usdc.deploymentTransaction()?.hash);
  console.log();

  console.log("Waiting for confirmations...");
  await usdc.deploymentTransaction()?.wait(3);
  console.log("Confirmed!");
  console.log();

  const deploymentInfo = {
    network: "sepolia",
    chainId: 11155111,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      ReputationSystem: repAddress,
      WorldCupBetting: bettingAddress,
      MockUSDC: usdcAddress,
    },
    etherscan: {
      ReputationSystem: `https://sepolia.etherscan.io/address/${repAddress}`,
      WorldCupBetting: `https://sepolia.etherscan.io/address/${bettingAddress}`,
      MockUSDC: `https://sepolia.etherscan.io/address/${usdcAddress}`,
    },
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `sepolia-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));

  console.log("═══════════════════════════════════════════════════════════");
  console.log(" DEPLOYMENT SUCCESSFUL!");
  console.log("═══════════════════════════════════════════════════════════");
  console.log();
  console.log(" Contract Addresses:");
  console.log("   ReputationSystem:", repAddress);
  console.log("   WorldCupBetting:", bettingAddress);
  console.log("   Mock USDC:", usdcAddress);
  console.log();
  console.log(" View on Etherscan:");
  console.log("   ReputationSystem:");
  console.log("   " + deploymentInfo.etherscan.ReputationSystem);
  console.log();
  console.log("   WorldCupBetting:");
  console.log("   " + deploymentInfo.etherscan.WorldCupBetting);
  console.log();
  console.log("   Mock USDC:");
  console.log("   " + deploymentInfo.etherscan.MockUSDC);
  console.log();
  console.log(" Deployment info saved to:", filepath);
  console.log();
  console.log(" Verify contracts on Etherscan:");
  console.log("   npx hardhat verify --network sepolia " + repAddress);
  console.log("   npx hardhat verify --network sepolia " + bettingAddress + " " + repAddress);
  console.log('   npx hardhat verify --network sepolia ' + usdcAddress + ' "Mock USDC" "USDC"');
  console.log();
  console.log(" Share this link:");
  console.log("   " + deploymentInfo.etherscan.WorldCupBetting);
  console.log();
  console.log("═══════════════════════════════════════════════════════════");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

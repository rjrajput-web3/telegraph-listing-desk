import { readFileSync, existsSync } from 'node:fs';
import { createWalletClient, createPublicClient, http, parseAbi } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';

const keyPath = existsSync('.secrets/throwaway-sepolia.key')
  ? '.secrets/throwaway-sepolia.key'
  : 'throwaway-sepolia.key';
let key = readFileSync(keyPath, 'utf8').trim();
if (!key.startsWith('0x')) key = '0x' + key;

const account = privateKeyToAccount(key);
const USDC = '0xcc194e1a843B658526D0D5C431f670028582Ae17';
const DIAMOND = '0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b';
const AMOUNT = 2000000n; // 2.00 test USDC

const transport = http('https://ethereum-sepolia-rpc.publicnode.com');
const wallet = createWalletClient({ account, chain: sepolia, transport });
const pub = createPublicClient({ chain: sepolia, transport });

const erc20 = parseAbi(['function approve(address spender, uint256 amount) external returns (bool)']);
const ledger = parseAbi(['function depositUSDC(uint256 amount) external']);

const approveHash = await wallet.writeContract({ address: USDC, abi: erc20, functionName: 'approve', args: [DIAMOND, AMOUNT] });
console.log('approve tx:', approveHash);
const r1 = await pub.waitForTransactionReceipt({ hash: approveHash });
console.log('approve status:', r1.status);

const depHash = await wallet.writeContract({ address: DIAMOND, abi: ledger, functionName: 'depositUSDC', args: [AMOUNT] });
console.log('deposit tx:', depHash);
const r2 = await pub.waitForTransactionReceipt({ hash: depHash });
console.log('deposit status:', r2.status);

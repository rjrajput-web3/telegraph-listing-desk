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
const abi = parseAbi([
  'function mint(address to, uint256 amount) external',
  'function balanceOf(address owner) view returns (uint256)',
]);

const transport = http('https://ethereum-sepolia-rpc.publicnode.com');
const wallet = createWalletClient({ account, chain: sepolia, transport });
const pub = createPublicClient({ chain: sepolia, transport });

const before = await pub.readContract({ address: USDC, abi, functionName: 'balanceOf', args: [account.address] });
console.log('USDC before:', before.toString());

const hash = await wallet.writeContract({
  address: USDC, abi, functionName: 'mint',
  args: [account.address, 10000000n],
});
console.log('mint tx:', hash);
const receipt = await pub.waitForTransactionReceipt({ hash });
console.log('mint status:', receipt.status);

const after = await pub.readContract({ address: USDC, abi, functionName: 'balanceOf', args: [account.address] });
console.log('USDC after:', after.toString());

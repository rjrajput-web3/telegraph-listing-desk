#!/bin/bash
NODE="https://devnode.telegraphprotocol.com/engine/v1/ask"
post() { # $1=name $2=json
  curl -s -m 60 -D "headers_$1.txt" -o "body_$1.json" -w "%{http_code}" -X POST "$NODE" -H "Content-Type: application/json" -d "$2" > "status_$1.txt"
  echo "$1 -> HTTP $(cat status_$1.txt)"
}
post ONCHAIN_METRIC_VERIFY_GENERAL '{"intent":"ONCHAIN_METRIC_VERIFY_GENERAL","params":{"address":"0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48","block":26427000,"chain":"ethereum","metric":"balance"}}'
post SANCTIONS_SCREENING_MATCH_GENERAL '{"intent":"SANCTIONS_SCREENING_MATCH_GENERAL","params":{"name":"Ada Lovelace"}}'
post SOCIAL_BOT_DETECTION_GENERAL '{"intent":"SOCIAL_BOT_DETECTION_GENERAL","params":{"account":"VitalikButerin"}}'
post CODE_REVIEW_GENERAL '{"intent":"CODE_REVIEW_GENERAL","params":{"code":"function transfer(address to,uint amt) public returns(bool){balances[msg.sender]-=amt;balances[to]+=amt;return true;}"}}'
post SECURITY_REVIEW_GENERAL '{"intent":"SECURITY_REVIEW_GENERAL","params":{"target":"ERC-20 token contract 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 (USDC) on Ethereum mainnet"}}'
post AUDIT_QUERY_ONLY '{"intent":"SMART_CONTRACT_AUDIT_GENERAL","query":"Audit the USDC ERC-20 contract 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 for critical vulnerabilities"}'
post FAIL_INVALID_PARAM '{"intent":"ONCHAIN_METRIC_VERIFY_GENERAL","params":{"address":"not-an-address","block":-5,"chain":"solana","metric":"balance"}}'
post FAIL_UNKNOWN_INTENT '{"intent":"NO_SUCH_INTENT_XYZ","params":{}}'

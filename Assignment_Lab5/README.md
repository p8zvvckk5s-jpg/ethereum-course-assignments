# Assignment / Lab 5 - Hua Yujing

## Final local-work scope (2026-12-04)

The TA clarified that students without cloud accounts may work locally and defer cloud deployment. The primary working demonstration uses actual Solidity bytecode on a local Ganache EVM with native development ETH stakes and transfers. It is not the earlier hand-written Fabric balance simulation. The external oracle response/proof is explicitly mocked. No cloud, Sepolia or mainnet deployment is claimed.

The final report is `Assignment_Lab5_Hua_Yujing.pdf`. It includes the original supplied cover, completed name/date/signature, Fabric/IOTA answers, the five-cloud review and actual execution screenshots.

## Reproduce

Requires Node.js 20 or newer. Run:

```text
npm ci
npm run test:evm
npm run demo:evm
```

Open http://127.0.0.1:18088 . Startup deploys the contract on chain 31337 and prepares 99 bets. Connect the local account, choose 1-10, send a 0.001 test-ETH bet, request the result, submit the explicitly labeled mock callback, and claim for completed round 1 if eligible. A predictable fixture winning number is displayed to demonstrate the claim path; it is not fair randomness.

The RPC server binds to 127.0.0.1:18547 and the website to loopback. Disposable unlocked accounts are development fixtures, not a production wallet/login system. No private keys are exported. Restarting resets the chain. Never send real funds to these addresses or deploy the local mock artifact publicly.

Optional browser verification (requires installed Edge): `npm install --no-save playwright@1.62.1`, then `npm run test:browser` while the EVM demo is running.

## Executed evidence

- `evidence/evm-tests.json`: 21 passed EVM checks and 121 successful test receipts; rejected cases are asserted separately.
- `evidence/evm-deployment.json`: contract/deployment hash, receipt status 1, compiler and 99 startup bet receipts.
- `evidence/evm-browser-check.json`: 8 passed browser checks, four EVM receipts, no page errors and displayed native-ETH claim value.
- `evidence/evm-browser-100.png`, `evm-browser-claimed.png`, `evm-browser-mobile.png`: screenshots from the actual run.
- `evm/artifacts/Casino.local.json`: ABI and local-only bytecode compiled using solc 0.4.24, optimizer 200 runs.

Local hashes cannot be found on Etherscan. These results do not establish oracle proof verification, fair randomness, production security, cloud use or Fabric consensus. The legacy toolchain is retained only for this tutorial exercise.

## Rules preserved

Native test-ETH stakes, choices 1-10, 100 entries in the main round, one bet per address/round, equal winner shares, deterministic integer remainder, separate claims, no-winner refunds and seven-day expiry refunds are tested. A separate two-participant boundary fixture exercises the no-winner refund path. Larger stakes do not buy extra winning shares. Claims reduce liabilities before external transfer and use a reentrancy guard.

`MockOraclize.sol` supplies the oracle API shape and local operator authentication only; it does not verify a Ledger proof. The local result is deliberately predictable. The Solidity source is the earlier tutorial adaptation reused for this lab, not a new audited contract.

## Optional Fabric/cloud prototype

`chaincode/`, `app/`, `deployment/` and `build/` retain the native-Fabric extension for IBM and Oracle. It uses non-redeemable teaching credits and seed commit/reveal. Those are NOT the asset/oracle model of the primary EVM submission; no approval of credit substitution is assumed.

The extension has 11 separately recorded local state/adapter/HTTP checks and generated metadata. It has not run real Fabric peers, CAs, orderers or MVCC. Oracle REST compatibility remains untested live. HTTP success is not treated as proof of VALID commit. `npm test` runs the optional extension tests; `npm run demo` opens its separate credit mock on port 8055. Use `demo:evm` for the actual ETH application.

The deployment guides are deferred procedures. Archives are packages, not deployments. Keep secrets/private keys outside Git. The TA exception removes the immediate cloud-account obstacle; it does not imply that cloud deployment occurred.

## Submission

Repository: https://github.com/p8zvvckk5s-jpg/ethereum-course-assignments/tree/main/Assignment_Lab5

The instructor previously confirmed that public repository access is sufficient; collaborator invitations are not required under that clarification. The repository is public. The student must upload the final PDF/code to Univ.AI LMS. No LMS upload is claimed.

Tutorial concept: Merunas Grincalaitis / merlox. The supplied tutorial MIT license is preserved in `TUTORIAL_LICENSE.txt`.

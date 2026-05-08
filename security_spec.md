# Security Specification: LoRa-SYS Explorer

## 1. Data Invariants
- nodeData must contain valid RSSI, SNR, and GPS coordinates.
- Each telemetry point must correspond to a valid nodeId and have a server timestamp or valid ISO timestamp.
- For explorer purposes, data is publicly readable but writes are restricted to valid schemas only.

## 2. The "Dirty Dozen" Payloads (Logical Attack Vectors)

1. **The Ghost Field Attack**: NodeData with `isVerified: true` (shadow field).
2. **The ID Poisoning Attack**: document ID with 2KB of junk characters.
3. **The Identity Spoofing Attack**: Trying to set `nodeId` to 'gateway-admin' to override system nodes.
4. **The Resource Exhaustion Attack**: `rssi` as a 1MB string instead of a number.
5. **The Temporal Fraud Attack**: `timestamp` as 2099-01-01.
6. **The Orphan Record Attack**: Creating data in `/nodes/non-existent-node/data/xyz`.
7. **The Bulk Deletion Attack**: Attempting to delete the entire `nodes` collection.
8. **The GPS Spoofing Attack**: `latitude` set to 500 (out of range).
9. **The Packet Loss Manipulation**: Setting `packetsReceived` higher than `packetsSent`.
10. **The PII Leak Attempt**: Injecting `user_email: 'target@example.com'` into telemetry.
11. **The Snapshot Flooding**: Creating documents with identical timestamps to break ordering.
12. **The Unauthorized Metadata Update**: Trying to update `nodeId` on an existing record.

## 3. Test Cases (firestore.rules.test.ts concept)
- `PERMISSION_DENIED` on any write containing keys not in schema.
- `PERMISSION_DENIED` on nodeId mismatches.
- `PERMISSION_DENIED` on deleting any node data.
- `PERMISSION_DENIED` on writes with invalid types.

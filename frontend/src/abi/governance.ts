export const governanceAbi = [
  {
    type: "constructor",
    inputs: [
      { name: "_zkl", type: "address", internalType: "contract IERC20" },
      { name: "_owner", type: "address" }
    ],
    stateMutability: "nonpayable"
  },
  { type: "function", name: "TALLY_COOLDOWN", inputs: [], outputs: [{ name: "", type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "owner", inputs: [], outputs: [{ name: "", type: "address" }], stateMutability: "view" },
  {
    type: "function", name: "transferOwnership",
    inputs: [{ name: "newOwner", type: "address" }],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "event", name: "OwnershipTransferred",
    inputs: [
      { name: "previousOwner", type: "address", indexed: true },
      { name: "newOwner", type: "address", indexed: true }
    ],
    anonymous: false
  },
  { type: "error", name: "NotOwner", inputs: [] },
  { type: "error", name: "ZeroAddress", inputs: [] },
  { type: "function", name: "MAX_TITLE_LEN", inputs: [], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "MAX_DESCRIPTION_LEN", inputs: [], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "zkl", inputs: [], outputs: [{ name: "", type: "address" }], stateMutability: "view" },
  {
    type: "function", name: "createProposal",
    inputs: [
      { name: "title", type: "string" },
      { name: "description", type: "string" },
      { name: "startTime", type: "uint64" },
      { name: "endTime", type: "uint64" }
    ],
    outputs: [{ name: "id", type: "bytes32" }],
    stateMutability: "nonpayable"
  },
  {
    type: "function", name: "mirrorProposal",
    inputs: [
      { name: "originalCreator", type: "address" },
      { name: "title", type: "string" },
      { name: "description", type: "string" },
      { name: "startTime", type: "uint64" },
      { name: "endTime", type: "uint64" }
    ],
    outputs: [{ name: "id", type: "bytes32" }],
    stateMutability: "nonpayable"
  },
  {
    type: "function", name: "castVote",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "choice", type: "uint8" }
    ],
    outputs: [], stateMutability: "nonpayable"
  },
  {
    type: "function", name: "tally",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [], stateMutability: "nonpayable"
  },
  {
    type: "function", name: "proposalCount",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function", name: "listProposals",
    inputs: [
      { name: "offset", type: "uint256" },
      { name: "limit", type: "uint256" }
    ],
    outputs: [{
      name: "page", type: "tuple[]",
      components: [
        { name: "id", type: "bytes32" },
        { name: "creator", type: "address" },
        { name: "title", type: "string" },
        { name: "description", type: "string" },
        { name: "startTime", type: "uint64" },
        { name: "endTime", type: "uint64" },
        { name: "tallyAvailableAt", type: "uint64" },
        { name: "tallied", type: "bool" },
        { name: "finalFor", type: "uint256" },
        { name: "finalAgainst", type: "uint256" },
        { name: "finalAbstain", type: "uint256" }
      ]
    }],
    stateMutability: "view"
  },
  {
    type: "function", name: "getProposal",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [{
      name: "", type: "tuple",
      components: [
        { name: "id", type: "bytes32" },
        { name: "creator", type: "address" },
        { name: "title", type: "string" },
        { name: "description", type: "string" },
        { name: "startTime", type: "uint64" },
        { name: "endTime", type: "uint64" },
        { name: "tallyAvailableAt", type: "uint64" },
        { name: "tallied", type: "bool" },
        { name: "finalFor", type: "uint256" },
        { name: "finalAgainst", type: "uint256" },
        { name: "finalAbstain", type: "uint256" }
      ]
    }],
    stateMutability: "view"
  },
  {
    type: "function", name: "getState",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view"
  },
  {
    type: "function", name: "getLiveTally",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [
      { name: "forVotes", type: "uint256" },
      { name: "againstVotes", type: "uint256" },
      { name: "abstainVotes", type: "uint256" },
      { name: "totalVoters", type: "uint256" }
    ],
    stateMutability: "view"
  },
  {
    type: "function", name: "voterCount",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function", name: "voterChoice",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "voter", type: "address" }
    ],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view"
  },
  {
    type: "function", name: "voteHistoryCount",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "function", name: "getVoteHistory",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "offset", type: "uint256" },
      { name: "limit", type: "uint256" }
    ],
    outputs: [{
      name: "page", type: "tuple[]",
      components: [
        { name: "voter", type: "address" },
        { name: "choice", type: "uint8" },
        { name: "timestamp", type: "uint64" },
        { name: "blockNumber", type: "uint64" }
      ]
    }],
    stateMutability: "view"
  },
  {
    type: "function", name: "getVoters",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "offset", type: "uint256" },
      { name: "limit", type: "uint256" }
    ],
    outputs: [
      { name: "addrs", type: "address[]" },
      { name: "choices", type: "uint8[]" },
      { name: "currentBalances", type: "uint256[]" }
    ],
    stateMutability: "view"
  },
  {
    type: "event", name: "ProposalCreated",
    inputs: [
      { name: "id", type: "bytes32", indexed: true },
      { name: "creator", type: "address", indexed: true },
      { name: "startTime", type: "uint64", indexed: false },
      { name: "endTime", type: "uint64", indexed: false }
    ],
    anonymous: false
  },
  {
    type: "event", name: "VoteCast",
    inputs: [
      { name: "id", type: "bytes32", indexed: true },
      { name: "voter", type: "address", indexed: true },
      { name: "choice", type: "uint8", indexed: false }
    ],
    anonymous: false
  },
  {
    type: "event", name: "Tallied",
    inputs: [
      { name: "id", type: "bytes32", indexed: true },
      { name: "forVotes", type: "uint256", indexed: false },
      { name: "againstVotes", type: "uint256", indexed: false },
      { name: "abstainVotes", type: "uint256", indexed: false }
    ],
    anonymous: false
  },
  { type: "error", name: "AlreadyExists", inputs: [] },
  { type: "error", name: "AlreadyTallied", inputs: [] },
  { type: "error", name: "CooldownNotPassed", inputs: [] },
  { type: "error", name: "InvalidChoice", inputs: [] },
  { type: "error", name: "InvalidDescription", inputs: [] },
  { type: "error", name: "InvalidTitle", inputs: [] },
  { type: "error", name: "InvalidWindow", inputs: [] },
  { type: "error", name: "NotActive", inputs: [] },
  { type: "error", name: "NotFound", inputs: [] },
] as const;

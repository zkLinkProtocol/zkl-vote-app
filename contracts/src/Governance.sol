// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
}

/// @title ZKL Snapshot-style Governance
/// @notice Text-only proposals. Tally reads ZKL balanceOf at tally time — holders
///         must keep their ZKL until tally to have their vote counted.
contract Governance {
    uint64 public constant TALLY_COOLDOWN = 1 hours;
    uint256 public constant MAX_TITLE_LEN = 200;
    uint256 public constant MAX_DESCRIPTION_LEN = 20_000;

    IERC20 public immutable zkl;
    address public owner;

    enum Choice { None, For, Against, Abstain }
    enum State { Pending, Active, Cooldown, Tallied }

    struct Proposal {
        bytes32 id;
        address creator;
        string title;
        string description;
        uint64 startTime;
        uint64 endTime;
        uint64 tallyAvailableAt;
        bool tallied;
        uint256 finalFor;
        uint256 finalAgainst;
        uint256 finalAbstain;
    }

    /// @notice Append-only record of a single `castVote` action. Includes every
    ///         change of mind, so front-ends can paginate directly instead of
    ///         scanning logs on the RPC.
    struct VoteRecord {
        address voter;
        Choice choice;
        uint64 timestamp;
        uint64 blockNumber;
    }

    Proposal[] private _proposals;
    mapping(bytes32 => uint256) private _idToIndexPlusOne;
    mapping(bytes32 => address[]) private _voters;
    mapping(bytes32 => mapping(address => Choice)) private _choiceOf;
    mapping(bytes32 => VoteRecord[]) private _voteHistory;

    event ProposalCreated(bytes32 indexed id, address indexed creator, uint64 startTime, uint64 endTime);
    event ProposalMirrored(bytes32 indexed id, address indexed caller, address indexed originalCreator);
    event VoteCast(bytes32 indexed id, address indexed voter, Choice choice);
    event Tallied(bytes32 indexed id, uint256 forVotes, uint256 againstVotes, uint256 abstainVotes);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error InvalidTitle();
    error InvalidDescription();
    error InvalidWindow();
    error AlreadyExists();
    error NotFound();
    error NotActive();
    error InvalidChoice();
    error CooldownNotPassed();
    error AlreadyTallied();
    error NotOwner();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(IERC20 _zkl, address _owner) {
        if (address(_zkl) == address(0) || _owner == address(0)) revert ZeroAddress();
        zkl = _zkl;
        owner = _owner;
        emit OwnershipTransferred(address(0), _owner);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        address prev = owner;
        owner = newOwner;
        emit OwnershipTransferred(prev, newOwner);
    }

    // ========== Write ==========

    function createProposal(
        string calldata title,
        string calldata description,
        uint64 startTime,
        uint64 endTime
    ) external onlyOwner returns (bytes32 id) {
        _validateMeta(title, description);
        if (startTime < block.timestamp || endTime <= startTime) revert InvalidWindow();
        id = _storeProposal(msg.sender, title, description, startTime, endTime);
        emit ProposalCreated(id, msg.sender, startTime, endTime);
    }

    /// @notice Replicates a proposal created on the other chain. Anyone may call
    ///         with the original parameters; because `creator` is part of the id,
    ///         mismatched params yield a different id (i.e. a separate proposal).
    function mirrorProposal(
        address originalCreator,
        string calldata title,
        string calldata description,
        uint64 startTime,
        uint64 endTime
    ) external onlyOwner returns (bytes32 id) {
        _validateMeta(title, description);
        if (endTime <= startTime) revert InvalidWindow();
        id = _storeProposal(originalCreator, title, description, startTime, endTime);
        emit ProposalMirrored(id, msg.sender, originalCreator);
    }

    function castVote(bytes32 id, Choice choice) external {
        if (choice == Choice.None) revert InvalidChoice();
        uint256 idxP1 = _idToIndexPlusOne[id];
        if (idxP1 == 0) revert NotFound();
        Proposal storage p = _proposals[idxP1 - 1];
        if (block.timestamp < p.startTime || block.timestamp >= p.endTime) revert NotActive();

        if (_choiceOf[id][msg.sender] == Choice.None) {
            _voters[id].push(msg.sender);
        }
        _choiceOf[id][msg.sender] = choice;
        _voteHistory[id].push(VoteRecord({
            voter: msg.sender,
            choice: choice,
            timestamp: uint64(block.timestamp),
            blockNumber: uint64(block.number)
        }));
        emit VoteCast(id, msg.sender, choice);
    }

    function tally(bytes32 id) external {
        uint256 idxP1 = _idToIndexPlusOne[id];
        if (idxP1 == 0) revert NotFound();
        Proposal storage p = _proposals[idxP1 - 1];
        if (p.tallied) revert AlreadyTallied();
        if (block.timestamp < p.tallyAvailableAt) revert CooldownNotPassed();

        (uint256 f, uint256 a, uint256 b) = _sumBalances(id);
        p.finalFor = f;
        p.finalAgainst = a;
        p.finalAbstain = b;
        p.tallied = true;
        emit Tallied(id, f, a, b);
    }

    // ========== Views ==========

    function getProposal(bytes32 id) external view returns (Proposal memory) {
        uint256 idxP1 = _idToIndexPlusOne[id];
        if (idxP1 == 0) revert NotFound();
        return _proposals[idxP1 - 1];
    }

    function getState(bytes32 id) external view returns (State) {
        uint256 idxP1 = _idToIndexPlusOne[id];
        if (idxP1 == 0) revert NotFound();
        Proposal storage p = _proposals[idxP1 - 1];
        if (p.tallied) return State.Tallied;
        if (block.timestamp < p.startTime) return State.Pending;
        if (block.timestamp < p.endTime) return State.Active;
        return State.Cooldown;
    }

    function proposalCount() external view returns (uint256) {
        return _proposals.length;
    }

    /// @notice Paginated proposal list in newest-first order.
    function listProposals(uint256 offset, uint256 limit) external view returns (Proposal[] memory page) {
        uint256 total = _proposals.length;
        if (offset >= total || limit == 0) return new Proposal[](0);
        uint256 end = offset + limit;
        if (end > total) end = total;
        uint256 len = end - offset;
        page = new Proposal[](len);
        for (uint256 i = 0; i < len; ++i) {
            page[i] = _proposals[total - 1 - offset - i];
        }
    }

    /// @notice Live (pre-tally) balance-weighted totals. Reverts after tally — use
    ///         `getProposal` to get finalised numbers.
    function getLiveTally(bytes32 id)
        external
        view
        returns (uint256 forVotes, uint256 againstVotes, uint256 abstainVotes, uint256 totalVoters)
    {
        uint256 idxP1 = _idToIndexPlusOne[id];
        if (idxP1 == 0) revert NotFound();
        totalVoters = _voters[id].length;
        (forVotes, againstVotes, abstainVotes) = _sumBalances(id);
    }

    function voterCount(bytes32 id) external view returns (uint256) {
        return _voters[id].length;
    }

    function voterChoice(bytes32 id, address voter) external view returns (Choice) {
        return _choiceOf[id][voter];
    }

    /// @notice Count of append-only vote records for this proposal (including
    ///         changes-of-mind; greater than or equal to voterCount).
    function voteHistoryCount(bytes32 id) external view returns (uint256) {
        return _voteHistory[id].length;
    }

    /// @notice Paginated append-only vote history in newest-first order.
    ///         Front-ends should use this instead of scanning VoteCast events.
    function getVoteHistory(bytes32 id, uint256 offset, uint256 limit)
        external
        view
        returns (VoteRecord[] memory page)
    {
        VoteRecord[] storage arr = _voteHistory[id];
        uint256 total = arr.length;
        if (offset >= total || limit == 0) return new VoteRecord[](0);
        uint256 end = offset + limit;
        if (end > total) end = total;
        uint256 len = end - offset;
        page = new VoteRecord[](len);
        for (uint256 i = 0; i < len; ++i) {
            page[i] = arr[total - 1 - offset - i];
        }
    }

    function getVoters(bytes32 id, uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory addrs, Choice[] memory choices, uint256[] memory currentBalances)
    {
        address[] storage voters = _voters[id];
        uint256 total = voters.length;
        if (offset >= total || limit == 0) {
            return (new address[](0), new Choice[](0), new uint256[](0));
        }
        uint256 end = offset + limit;
        if (end > total) end = total;
        uint256 len = end - offset;
        addrs = new address[](len);
        choices = new Choice[](len);
        currentBalances = new uint256[](len);
        for (uint256 i = 0; i < len; ++i) {
            address v = voters[offset + i];
            addrs[i] = v;
            choices[i] = _choiceOf[id][v];
            currentBalances[i] = zkl.balanceOf(v);
        }
    }

    // ========== Internal ==========

    function _computeId(
        address creator,
        string memory title,
        string memory description,
        uint64 startTime,
        uint64 endTime
    ) internal pure returns (bytes32) {
        return keccak256(abi.encode(creator, title, description, startTime, endTime));
    }

    function _validateMeta(string calldata title, string calldata description) internal pure {
        uint256 tLen = bytes(title).length;
        if (tLen == 0 || tLen > MAX_TITLE_LEN) revert InvalidTitle();
        if (bytes(description).length > MAX_DESCRIPTION_LEN) revert InvalidDescription();
    }

    function _storeProposal(
        address creator,
        string calldata title,
        string calldata description,
        uint64 startTime,
        uint64 endTime
    ) internal returns (bytes32 id) {
        id = _computeId(creator, title, description, startTime, endTime);
        if (_idToIndexPlusOne[id] != 0) revert AlreadyExists();
        _proposals.push(Proposal({
            id: id,
            creator: creator,
            title: title,
            description: description,
            startTime: startTime,
            endTime: endTime,
            tallyAvailableAt: endTime + TALLY_COOLDOWN,
            tallied: false,
            finalFor: 0,
            finalAgainst: 0,
            finalAbstain: 0
        }));
        _idToIndexPlusOne[id] = _proposals.length;
    }

    function _sumBalances(bytes32 id)
        internal
        view
        returns (uint256 forVotes, uint256 againstVotes, uint256 abstainVotes)
    {
        address[] storage voters = _voters[id];
        uint256 n = voters.length;
        for (uint256 i = 0; i < n; ++i) {
            address v = voters[i];
            uint256 bal = zkl.balanceOf(v);
            if (bal == 0) continue;
            Choice c = _choiceOf[id][v];
            if (c == Choice.For) forVotes += bal;
            else if (c == Choice.Against) againstVotes += bal;
            else if (c == Choice.Abstain) abstainVotes += bal;
        }
    }
}

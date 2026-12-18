// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// Deploy two copies: the fake airdrop spender, and the one that already holds an old approval.
/// `collect` is what makes an approval dangerous. The demo never calls it.
contract Spender {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    function collect(address token, address from, uint256 amount) external {
        require(msg.sender == owner, "not owner");
        require(IERC20(token).transferFrom(from, owner, amount), "transfer failed");
    }
}

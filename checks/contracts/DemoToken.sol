// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.1.0/contracts/token/ERC20/ERC20.sol";

/// Test USDT on Fuji. Mint 1,000 tokens (6 decimals) to `holder`.
contract DemoToken is ERC20 {
    constructor(address holder) ERC20("Test USDT", "USDT") {
        _mint(holder, 1_000 * 10 ** decimals());
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }
}

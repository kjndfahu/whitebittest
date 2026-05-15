# Технічне пояснення роботи контракту WorldCupBetting

## Сценарій B: Як працюють комісії

У сценарії B два учасники роблять ставки на протилежні результати матчу:
- Учасник 1 ставить 1 ETH на "YES"
- Учасник 2 ставить 1 ETH на "NO"
- Загальний пул становить 2 ETH

### Механізм нарахування комісій

Коли ринок вирішується і переможець забирає виграш, платформа стягує комісію 2% від виплати переможця.

#### Крок 1: Розрахунок виплати

```solidity
uint256 totalWinningShares = outcomeShares[bet.marketId][market.winningOutcome];
uint256 totalPool = getTotalPool(bet.marketId);
uint256 payout = (bet.shares * totalPool) / totalWinningShares;
```

Переможець отримує пропорційну частину всього пулу на основі своїх шарів (shares).

#### Крок 2: Вирахування комісії

```solidity
uint256 fee = (payout * PLATFORM_FEE) / FEE_DENOMINATOR;
uint256 netPayout = payout - fee;
```

Де:
- PLATFORM_FEE = 2
- FEE_DENOMINATOR = 100
- Тобто комісія = 2%

#### Крок 3: Збереження комісії

```solidity
collectedFees[market.tokenAddress] += fee;
```

Комісія зберігається в маппінгу `collectedFees` окремо для кожного типу токену (ETH або ERC20).

#### Крок 4: Виплата переможцю

```solidity
if (market.tokenAddress == address(0)) {
    (bool success, ) = payable(msg.sender).call{value: netPayout}("");
    require(success, "ETH transfer failed");
} else {
    IERC20(market.tokenAddress).safeTransfer(msg.sender, netPayout);
}
```

Переможець отримує виплату мінус комісія.

### Приклад розрахунку

Якщо загальний пул 2 ETH і переможець має 100% виграшних шарів:
- Повна виплата: 2 ETH
- Комісія: 2 ETH × 2% = 0.04 ETH
- Чиста виплата переможцю: 2 ETH - 0.04 ETH = 1.96 ETH

### Виведення комісій власником

Власник контракту може вивести накопичені комісії:

```solidity
function withdrawFees(address _tokenAddress) external onlyOwner nonReentrant {
    uint256 fees = collectedFees[_tokenAddress];
    require(fees > 0, "No fees to withdraw");
    
    collectedFees[_tokenAddress] = 0;
    
    if (_tokenAddress == address(0)) {
        (bool success, ) = payable(owner()).call{value: fees}("");
        require(success, "ETH transfer failed");
    } else {
        IERC20(_tokenAddress).safeTransfer(owner(), fees);
    }
}
```

Важливі моменти:
- Комісія стягується тільки з переможців
- Ті, хто програв, не платять комісію
- Комісія зберігається окремо для ETH та кожного ERC20 токену
- Тільки власник контракту може вивести комісії

---

## Сценарій G: Як переміщується власність позицій

### Загальна концепція

Сценарій G демонструє вторинний ринок, де учасник може продати свою ставку іншому учаснику до вирішення ринку.

### Механізм передачі власності

#### Крок 1: Розміщення позиції на продаж

Продавець виставляє свою ставку на продаж:

```solidity
function listPosition(uint256 _betId, uint256 _price) external {
    Bet storage bet = bets[_betId];
    require(msg.sender == bet.bettor, "Not your bet");
    require(!bet.claimed, "Bet already claimed");
    require(markets[bet.marketId].status == MarketStatus.Open, "Market not open");
    
    positionsForSale[_betId] = true;
    positionPrices[_betId] = _price;
}
```

Важливі перевірки:
- Тільки власник ставки може її виставити
- Ставка ще не була заклеймлена
- Ринок все ще відкритий

#### Крок 2: Покупка позиції

Покупець купує позицію:

```solidity
function buyPosition(uint256 _betId) external payable nonReentrant {
    require(positionsForSale[_betId], "Position not for sale");
    
    Bet storage bet = bets[_betId];
    Market storage market = markets[bet.marketId];
    address seller = bet.bettor;
    uint256 price = positionPrices[_betId];
    
    // Оновлення стану перед зовнішніми викликами (CEI pattern)
    bet.bettor = msg.sender;
    positionsForSale[_betId] = false;
    positionPrices[_betId] = 0;
    
    userBets[msg.sender].push(_betId);
    
    // Переказ оплати продавцю
    if (market.tokenAddress == address(0)) {
        require(msg.value >= price, "Insufficient ETH");
        (bool success, ) = payable(seller).call{value: price}("");
        require(success, "ETH transfer failed");
        
        if (msg.value > price) {
            (bool refundSuccess, ) = payable(msg.sender).call{value: msg.value - price}("");
            require(refundSuccess, "Refund failed");
        }
    } else {
        require(msg.value == 0, "Do not send ETH for ERC20 market");
        IERC20(market.tokenAddress).safeTransferFrom(msg.sender, seller, price);
    }
}
```

### Послідовність передачі власності

1. **Зміна власника ставки**
   ```solidity
   bet.bettor = msg.sender;
   ```
   Поле `bettor` у структурі `Bet` змінюється з адреси продавця на адресу покупця.

2. **Видалення з продажу**
   ```solidity
   positionsForSale[_betId] = false;
   positionPrices[_betId] = 0;
   ```
   Позиція більше не доступна для продажу.

3. **Додавання до списку ставок покупця**
   ```solidity
   userBets[msg.sender].push(_betId);
   ```
   ID ставки додається до масиву ставок нового власника.

4. **Переказ оплати**
   Гроші переказуються безпосередньо від покупця до продавця.

### Важливі аспекти

#### Збереження оригінальних параметрів ставки

При передачі власності зберігаються:
- Кількість шарів (shares)
- Сума ставки (amount)
- Індекс результату (outcomeIndex)
- ID ринку (marketId)

Змінюється тільки:
- Власник (bettor)

#### Право на виграш

Після покупки позиції новий власник отримує всі права:
- Якщо результат виграє, новий власник може заклеймити виграш
- Якщо результат програє, новий власник не отримує нічого
- Оригінальний продавець більше не має жодних прав на цю ставку

#### Приклад сценарію

1. Учасник A ставить 0.5 ETH на "YES"
2. Учасник A виставляє позицію на продаж за 0.55 ETH (з премією)
3. Учасник B купує позицію за 0.55 ETH
4. Гроші (0.55 ETH) йдуть учаснику A
5. Ринок вирішується, "YES" перемагає
6. Учасник B (новий власник) клеймить виграш
7. Учасник A не отримує нічого з виграшу (він вже продав позицію)

### Безпека передачі власності

Контракт використовує паттерн CEI (Checks-Effects-Interactions):

### Відмінності від оригінальної ставки

Важливо розуміти:
- Продавець отримує фіксовану ціну (може бути вище або нижче оригінальної ставки)
- Покупець бере на себе весь ризик результату
- Платформа не бере комісію з продажу на вторинному ринку
- Комісія 2% стягується тільки при клеймінгу виграшу

---

## Висновок

### Сценарій B (Комісії)
Комісії працюють як механізм монетизації платформи, стягуючи 2% від виплат переможців. Це забезпечує дохід платформі без впливу на тих, хто програв.

### Сценарій G (Передача власності)
Передача власності дозволяє учасникам виходити з позицій до вирішення ринку, створюючи ліквідність та можливість для спекуляцій. Новий власник отримує всі права та ризики оригінальної ставки.

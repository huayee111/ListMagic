let generatedReceipts = []; 

// ==========================================
// 💡 【隨時自由編輯區】商品專屬貼心小叮嚀設定
// ==========================================
const memoRules = [
    {
        keyword: "樣品",
        content: "\n親愛的買家您好！\n感謝您購買本公司的產品\n在此附贈樣品供您試用\n歡迎掃描名片加入客服\n或來電由專人替您服務\n非常期待您再次光臨！"
    },
    {
        keyword: "春單",
        content: "\n感謝您購買長春瞬間膠\n在此附贈同等配方型號的樣品供您試用，若使用的滿意，歡迎掃描QR Code加入我們名片上的Line客服詢問優惠價呦！\n感謝您!期待再次替您服務！"
    },
    {
        keyword: "UV光速膠",
        content: "【貼心小叮嚀】：\n感謝您購買UV光速膠\n開封後請盡速使用避免膠體硬化，如未使用完請確實密封完全，建議盡速使用完畢喲！\n期待再次替您服務！"
    },
    {
        keyword: "2：1 AB膠",
        content: "【貼心小叮嚀】：\n感謝您購買2：1 AB膠\n請用【重量比】2：1 的方式以同方向攪拌混合、切忌不規則攪拌，請務必確實混合才能確保AB膠能完全硬化！可放置在60~80度左右的烘箱中放置30~60分鐘去除氣泡喲！\n期待再次替您服務！"
    },
    {
        keyword: "(加強型4hr)",
        content: "【貼心小叮嚀】：\n感謝您購買加強型 AB膠\n請用【體積比】1：1的方式以同方向攪拌混合、切忌不規則攪拌，連同容器邊緣與刮刀上的膠都要刮下來，確實混合才能確保AB膠完全硬化！若覺得混合前的膠體難以攪拌，可以隔水加熱軟化膠體喲！\n期待再次替您服務！"
    },
    {
        keyword: "(基本型4hr)",
        content: "【貼心小叮嚀】：\n感謝您購買基本型 AB膠\n請用【體積比】1：1的方式以同方向攪拌混合、切忌不規則攪拌，連同容器邊緣與刮刀上的膠都要刮下來，確實混合才能確保AB膠完全硬化！若覺得混合前的膠體難以攪拌，可以隔水加熱軟化膠體喲！\n期待再次替您服務！"
    },
    {
        keyword: "(5分)",
        content: "【貼心小叮嚀】：\n感謝您購買AB膠(5分)\n請用【體積比】1：1的方式以同方向攪拌混合、切忌不規則攪拌，「請勿大量混合」及攪拌過久導致膠體瞬間硬化！若覺得混合前的膠體難以攪拌，可以隔水加熱軟化膠體喲！\n期待再次替您服務！"
    },
    {
        keyword: "(30分)",
        content: "【貼心小叮嚀】：\n感謝您購買AB膠(30分)\n請用【體積比】1：1的方式以同方向攪拌混合、切忌不規則攪拌，連同容器邊緣與刮刀上的膠都要刮下來，確實混合才能確保AB膠完全硬化！若覺得混合前的膠體難以攪拌，可以隔水加熱軟化膠體喲！\n期待再次替您服務！"
    }
];

// 當使用者貼上或輸入資料時，自動執行轉換與預覽
document.addEventListener('DOMContentLoaded', () => {
    const inputArea = document.getElementById('rawInputData');
    if (inputArea) {
        inputArea.addEventListener('input', processOrders);
        inputArea.addEventListener('keyup', processOrders);
        inputArea.addEventListener('paste', () => {
            setTimeout(processOrders, 100);
        });
    }
});

// 💡 輔助函式：清理多餘空白與換行（將連續空白/換行壓縮為單一空白並去除前後空白）
function normalizeSpace(str) {
    if (!str) return "";
    return String(str).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

// 💡 輔助函式：逐字元解析引號與換行，避免跨行儲存格打斷欄位結構
function parseTabSeparatedWithQuotes(rawText) {
    let rows = [];
    let currentRow = [];
    let currentCell = "";
    let inQuotes = false;

    for (let i = 0; i < rawText.length; i++) {
        let ch = rawText[i];
        let nextCh = rawText[i + 1];

        if (ch === '"') {
            if (inQuotes && nextCh === '"') {
                // 雙引號內的跳脫雙引號 ""
                currentCell += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === '\t' && !inQuotes) {
            currentRow.push(normalizeSpace(currentCell));
            currentCell = "";
        } else if ((ch === '\n' || (ch === '\r' && nextCh === '\n')) && !inQuotes) {
            if (ch === '\r') i++;
            currentRow.push(normalizeSpace(currentCell));
            currentCell = "";

            // 判斷是否為有效列
            let hasContent = currentRow.some(c => c !== "");
            if (hasContent) {
                // 若此列只有 1 格且沒有 \t 來源（代表是上一列不小心強制換行切出來的殘留文字），黏回上一列最後一格
                if (currentRow.length === 1 && rows.length > 0 && !/^\d{1,2}\/\d{1,2}(\s|$)/.test(currentRow[0]) && !/^[0-9A-Z]{10,25}$/.test(currentRow[0])) {
                    let prevRow = rows[rows.length - 1];
                    let lastIdx = prevRow.length - 1;
                    prevRow[lastIdx] = normalizeSpace((prevRow[lastIdx] || "") + " " + currentRow[0]);
                } else {
                    rows.push(currentRow);
                }
            }
            currentRow = [];
        } else if (ch === '\r' && !inQuotes) {
            // 單獨的 \r 視為換行
            currentRow.push(normalizeSpace(currentCell));
            currentCell = "";
            let hasContent = currentRow.some(c => c !== "");
            if (hasContent) {
                rows.push(currentRow);
            }
            currentRow = [];
        } else if ((ch === '\n' || ch === '\r') && inQuotes) {
            // 引號內的換行一律轉為單一空白，不切斷欄位
            currentCell += " ";
        } else {
            currentCell += ch;
        }
    }

    // 處理最後一格 / 最後一列
    if (currentCell !== "" || currentRow.length > 0) {
        currentRow.push(normalizeSpace(currentCell));
        if (currentRow.some(c => c !== "")) {
            if (currentRow.length === 1 && rows.length > 0 && !/^\d{1,2}\/\d{1,2}(\s|$)/.test(currentRow[0]) && !/^[0-9A-Z]{10,25}$/.test(currentRow[0])) {
                let prevRow = rows[rows.length - 1];
                let lastIdx = prevRow.length - 1;
                prevRow[lastIdx] = normalizeSpace((prevRow[lastIdx] || "") + " " + currentRow[0]);
            } else {
                rows.push(currentRow);
            }
        }
    }

    return rows;
}

function processOrders() {
    const rawText = document.getElementById('rawInputData');
    const previewBox = document.getElementById('previewBox');

    if (!rawText || !rawText.value.trim()) {
        previewBox.textContent = "尚未貼上資料，請在上方文字框貼上試算表內容。";
        generatedReceipts = [];
        return;
    }

    const rows = parseTabSeparatedWithQuotes(rawText.value);

    let orders = {};
    let currentOrderNo = "";

    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    rows.forEach(row => {
        // 💡 嚴格對應指定欄位，並清理多餘空白
        let orderNo = normalizeSpace(row[1]);        // B 欄：訂單編號
        let contactRaw = normalizeSpace(row[3]);     // D 欄：聯絡人
        let extraInfo = normalizeSpace(row[4]);      // E 欄：附加資訊
        let logisticsRaw = normalizeSpace(row[6]);   // G 欄：物流
        let addressMemoRaw = normalizeSpace(row[7]); // H 欄：物流碼
        let itemName = normalizeSpace(row[8]);       // I 欄：商品名稱
        let quantity = normalizeSpace(row[9]);       // J 欄：數量
        let totalAmount = normalizeSpace(row[12]);   // M 欄：總金額

        if (orderNo && orderNo !== "FALSE" && orderNo !== "₫" && orderNo !== "💀") {
            currentOrderNo = orderNo;
        }

        if (!currentOrderNo) return;

        // 姓名與 E 欄組合邏輯
        let contact = "未命名";
        if (contactRaw && contactRaw.length < 15 && contactRaw !== "FALSE") {
            contact = contactRaw;
            if (extraInfo && extraInfo !== "FALSE" && extraInfo !== "" && extraInfo !== "₫") {
                contact += `(${extraInfo})`;
            }
        }

        // 嚴格過濾 G 欄與 H 欄，排除下拉選單的 ← 符號
        let logistics = "";
        if (logisticsRaw && logisticsRaw !== "←" && !logisticsRaw.startsWith("←")) {
            logistics = logisticsRaw;
        }

        let addressMemo = "";
        if (addressMemoRaw && addressMemoRaw !== "FALSE" && addressMemoRaw !== "₫" && addressMemoRaw !== "←" && !addressMemoRaw.startsWith("←")) {
            addressMemo = addressMemoRaw;
        }

        let foundMemo = "";

        // 1. 檢查 G 欄是否帶有 ➤ 備註
        if (logisticsRaw.includes("➤")) {
            let parts = logisticsRaw.split("➤");
            logistics = normalizeSpace(parts[0]);
            if (parts[1] && normalizeSpace(parts[1]) !== "") {
                foundMemo = normalizeSpace(parts[1]);
            }
        }

        // 2. 檢查 H 欄是否帶有 ➤ 備註
        if (addressMemoRaw.includes("➤")) {
            let parts = addressMemoRaw.split("➤");
            addressMemo = normalizeSpace(parts[0]);
            if (parts[1] && normalizeSpace(parts[1]) !== "") {
                let memoCandidate = normalizeSpace(parts[1]);
                foundMemo = foundMemo ? normalizeSpace(foundMemo + " " + memoCandidate) : memoCandidate;
            }
        }

        let cleanAmount = totalAmount ? totalAmount.replace(/,/g, '') : "";

        if (!orders[currentOrderNo]) {
            orders[currentOrderNo] = {
                date: formattedDate,
                orderNo: currentOrderNo,
                contact: contact,
                logistics: logistics || "超商寄送",
                addressMemo: addressMemo || "無物流碼",
                memo: foundMemo,
                totalAmount: cleanAmount && !isNaN(cleanAmount) ? cleanAmount : "0",
                items: []
            };
        } else {
            if (contactRaw && contactRaw.length < 15 && contactRaw !== "FALSE") {
                orders[currentOrderNo].contact = contact;
            }
            if (logistics && logistics !== "" && logistics !== "←") orders[currentOrderNo].logistics = logistics;
            if (addressMemo && addressMemo !== "FALSE" && addressMemo !== "" && addressMemo !== "←") {
                orders[currentOrderNo].addressMemo = addressMemo;
            }
            if (foundMemo && !orders[currentOrderNo].memo.includes(foundMemo)) {
                orders[currentOrderNo].memo = orders[currentOrderNo].memo ? normalizeSpace(orders[currentOrderNo].memo + " " + foundMemo) : foundMemo;
            }
            if ((!orders[currentOrderNo].totalAmount || orders[currentOrderNo].totalAmount === "0") && cleanAmount && !isNaN(cleanAmount)) {
                orders[currentOrderNo].totalAmount = cleanAmount;
            }
        }

        // 精準鎖定 I 欄商品，保留所有文字，並自動切除後方黏到的長串條碼數字
        if (itemName && itemName !== "FALSE" && itemName !== "₫" && itemName !== "←" && itemName !== "💀" && !itemName.startsWith("←")) {
            let cleanName = itemName;
            let codeMatch = cleanName.match(/^(.*?)(\d{8,})$/);
            if (codeMatch) {
                cleanName = codeMatch[1].trim();
            }

            let cleanQty = quantity ? quantity.replace(/,/g, '') : "";

            let exists = orders[currentOrderNo].items.some(i => i.name === cleanName);
            if (!exists) {
                orders[currentOrderNo].items.push({
                    name: cleanName,
                    qty: cleanQty && !isNaN(cleanQty) ? cleanQty : ""
                });
            }
        }
    });

    generatedReceipts = [];
    let previewHtml = "";

    for (let key in orders) {
        let ord = orders[key];

        let mainReceipt = 
`姓名：${ord.contact}
訂編：${ord.orderNo}
---------------------
寄送方式：${ord.logistics}
物流碼：${ord.addressMemo}
━━━━━━━━━━━━━\n`;

        if (ord.items.length > 0) {
            ord.items.forEach(item => {
                let qtyStr = item.qty ? item.qty.trim() : "";
                let qtyDisplay = qtyStr !== "" ? `【${qtyStr}】` : `➤`;
                mainReceipt += `${qtyDisplay}${item.name}\n`;
            });
        } else {
            mainReceipt += `➤(請核對原始資料商品)\n`;
        }

        if (ord.memo) {
            mainReceipt += `備註：${ord.memo}\n`;
        }

        mainReceipt += 
`---------------------
總金額：$${ord.totalAmount}
━━━━━━━━━━━━
出單日期：${ord.date}`;

        generatedReceipts.push({ type: 'main', content: mainReceipt });
        previewHtml += mainReceipt + "\n\n================ [ 主單裁切處 ] ================\n\n";

        // 小叮嚀卡片
        let printedKeywords = new Set();
        ord.items.forEach(item => {
            memoRules.forEach(rule => {
                if (item.name.includes(rule.keyword) && !printedKeywords.has(rule.keyword)) {
                    printedKeywords.add(rule.keyword);
                    let slipText = rule.content;
                    generatedReceipts.push({ type: 'memo', content: slipText });
                    previewHtml += slipText + "\n\n---------------- [ 小叮嚀卡片裁切處 (置中) ] ----------------\n\n";
                }
            });
        });
    }

    previewBox.textContent = previewHtml;
}

/**
 * 透過系統預設列印視窗批次送出
 */
function printViaBrowserWindow() {
    if (generatedReceipts.length === 0) {
        alert('目前沒有可列印的訂單，請先貼上資料！');
        return;
    }

    let printWindow = window.open('', '_blank');
    let fullHtml = `
        <html>
        <head>
            <title>批次列印出貨單</title>
            <style>
                @page {
                    size: 58mm auto;
                    margin: 0;
                }
                body { 
                    font-family: monospace; 
                    font-size: 14px; 
                    font-weight: bold;
                    line-height: 1.3; 
                    width: 53mm; 
                    max-width: 53mm;
                    margin: 0; 
                    padding: 0; 
                    box-sizing: border-box;
                }
                pre { 
                    white-space: pre-wrap; 
                    margin: 0; 
                    width: 100%;
                    word-break: break-all;
                }
                .receipt-box {
                    page-break-after: always;
                    margin-bottom: 10px;
                    width: 53mm;
                }
                .receipt-main {
                    text-align: left; /* 主出貨單靠左 */
                }
                .receipt-memo {
                    text-align: center; /* 小叮嚀卡片置中 */
                }
            </style>
        </head>
        <body>
    `;
    
    generatedReceipts.forEach(item => {
        let className = item.type === 'memo' ? 'receipt-memo' : 'receipt-main';
        fullHtml += `<div class="receipt-box ${className}"><pre>${item.content}</pre></div>`;
    });
    
    fullHtml += `
        </body>
        </html>
    `;
    
    printWindow.document.write(fullHtml);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { 
        printWindow.print(); 
    }, 500);
}

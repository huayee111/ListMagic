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

function cleanCell(val) {
    if (val === undefined || val === null) return "";
    let s = String(val).trim();
    if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
        s = s.slice(1, -1);
    }
    return s.replace(/""/g, '"').replace(/\s+/g, ' ').trim();
}

// 僅合併「開頭以雙引號開啟且尚未結束」的跨行儲存格，不影響正常含 Tab 的列
function mergeQuotedMultiline(rawText) {
    const lines = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const result = [];
    let pending = "";
    let waitingCloseQuote = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (!waitingCloseQuote) {
            // 檢查此行是否有以 `"` 開頭且未閉合的儲存格（例如 `"11/30` 或 `"BH02華一蝦皮`）
            const parts = line.split('\t');
            const hasOpenQuoteCell = parts.some(cell => {
                const t = cell.trim();
                if (!t.startsWith('"')) return false;
                // 去掉開頭引號與成對跳脫引號後，若還有奇數個引號代表未閉合
                const stripped = t.slice(1).replace(/""/g, '');
                const singleQuotes = (stripped.match(/"/g) || []).length;
                return singleQuotes % 2 === 1;
            });

            if (hasOpenQuoteCell) {
                pending = line;
                waitingCloseQuote = true;
            } else {
                result.push(line);
            }
        } else {
            pending += " " + line.replace(/^\s+/, '');
            // 只要這一行遇到結尾引號 `"`（且不是純空白續行），就完成這格跨行合併
            if (line.includes('"')) {
                result.push(pending);
                pending = "";
                waitingCloseQuote = false;
            }
        }
    }

    if (pending !== "") {
        result.push(pending);
    }

    return result;
}

function processOrders() {
    const rawText = document.getElementById('rawInputData');
    const previewBox = document.getElementById('previewBox');

    if (!rawText || !rawText.value.trim()) {
        previewBox.textContent = "尚未貼上資料，請在上方文字框貼上試算表內容。";
        generatedReceipts = [];
        return;
    }

    const mergedLines = mergeQuotedMultiline(rawText.value);
    const rows = [];

    mergedLines.forEach(line => {
        if (!line.trim()) return;
        const cols = line.split('\t').map(c => cleanCell(c));
        if (cols.some(c => c !== "")) {
            rows.push(cols);
        }
    });

    let orders = {};
    let currentOrderNo = "";

    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    rows.forEach(row => {
        let orderNo = cleanCell(row[1]);        // B 欄：訂單編號
        let contactRaw = cleanCell(row[3]);     // D 欄：聯絡人
        let extraInfo = cleanCell(row[4]);      // E 欄：附加資訊
        let logisticsRaw = cleanCell(row[6]);   // G 欄：物流
        let addressMemoRaw = cleanCell(row[7]); // H 欄：物流碼
        let itemName = cleanCell(row[8]);       // I 欄：商品名稱
        let quantity = cleanCell(row[9]);       // J 欄：數量
        let totalAmount = cleanCell(row[12]);   // M 欄：總金額

        if (orderNo && orderNo !== "FALSE" && orderNo !== "₫" && orderNo !== "💀") {
            currentOrderNo = orderNo;
        }

        if (!currentOrderNo) return;

        let contact = "";
        if (contactRaw && contactRaw !== "FALSE" && contactRaw !== "₫") {
            contact = contactRaw;
            if (extraInfo && extraInfo !== "FALSE" && extraInfo !== "₫") {
                contact += `(${extraInfo})`;
            }
        }

        let logistics = "";
        if (logisticsRaw && !logisticsRaw.startsWith("←")) {
            logistics = logisticsRaw;
        }

        let addressMemo = "";
        if (addressMemoRaw && addressMemoRaw !== "FALSE" && addressMemoRaw !== "₫" && !addressMemoRaw.startsWith("←")) {
            addressMemo = addressMemoRaw;
        }

        let foundMemo = "";
        if (logisticsRaw.includes("➤")) {
            let parts = logisticsRaw.split("➤");
            logistics = cleanCell(parts[0]);
            if (parts[1]) foundMemo = cleanCell(parts[1]);
        }
        if (addressMemoRaw.includes("➤")) {
            let parts = addressMemoRaw.split("➤");
            addressMemo = cleanCell(parts[0]);
            if (parts[1]) {
                let memoPart = cleanCell(parts[1]);
                foundMemo = foundMemo ? `${foundMemo} ${memoPart}` : memoPart;
            }
        }

        let cleanAmount = totalAmount ? totalAmount.replace(/,/g, '') : "";

        if (!orders[currentOrderNo]) {
            orders[currentOrderNo] = {
                date: formattedDate,
                orderNo: currentOrderNo,
                contact: contact || "未命名",
                logistics: logistics || "超商寄送",
                addressMemo: addressMemo || "無物流碼",
                memo: foundMemo,
                totalAmount: cleanAmount && !isNaN(cleanAmount) ? cleanAmount : "0",
                items: []
            };
        } else {
            if (contact && orders[currentOrderNo].contact === "未命名") {
                orders[currentOrderNo].contact = contact;
            }
            if (logistics && orders[currentOrderNo].logistics === "超商寄送") {
                orders[currentOrderNo].logistics = logistics;
            }
            if (addressMemo && orders[currentOrderNo].addressMemo === "無物流碼") {
                orders[currentOrderNo].addressMemo = addressMemo;
            }
            if (foundMemo && !orders[currentOrderNo].memo.includes(foundMemo)) {
                orders[currentOrderNo].memo = orders[currentOrderNo].memo
                    ? `${orders[currentOrderNo].memo} ${foundMemo}`
                    : foundMemo;
            }
            if (orders[currentOrderNo].totalAmount === "0" && cleanAmount && !isNaN(cleanAmount)) {
                orders[currentOrderNo].totalAmount = cleanAmount;
            }
        }

        if (
            itemName &&
            itemName !== "FALSE" &&
            itemName !== "₫" &&
            itemName !== "∯" &&
            itemName !== "💀" &&
            !/^-?\d+(\.\d+)?$/.test(itemName) &&
            !itemName.startsWith("←") &&
            !itemName.includes("含稅") &&
            !itemName.includes("未稅") &&
            !itemName.includes("發票") &&
            !itemName.includes("名片")
        ) {
            let cleanName = itemName.replace(/(\d{8,})$/, '').trim();
            let cleanQty = quantity ? quantity.replace(/,/g, '') : "";

            if (cleanName) {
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
                let qtyDisplay = item.qty !== "" ? `【${item.qty}】` : `➤`;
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

        let printedKeywords = new Set();
        ord.items.forEach(item => {
            memoRules.forEach(rule => {
                if (item.name.includes(rule.keyword) && !printedKeywords.has(rule.keyword)) {
                    printedKeywords.add(rule.keyword);
                    generatedReceipts.push({ type: 'memo', content: rule.content });
                    previewHtml += rule.content + "\n\n---------------- [ 小叮嚀卡片裁切處 (置中) ] ----------------\n\n";
                }
            });
        });
    }

    previewBox.textContent = previewHtml;
}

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
                    text-align: left;
                }
                .receipt-memo {
                    text-align: center;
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

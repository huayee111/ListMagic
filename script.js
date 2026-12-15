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

// 解析試算表 TSV：壓平雙引號內的換行，保留每一筆獨立列
function parseTSVWithQuotedNewlines(rawStr) {
    const text = rawStr.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rows = [];
    let currentRow = [];
    let currentCell = "";
    let inQuotes = false;

    const cleanText = (s) => s.replace(/[\u00A0\u3000]/g, ' ').replace(/\s+/g, ' ').trim();

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const nextCh = text[i + 1];

        if (ch === '"') {
            if (inQuotes && nextCh === '"') {
                currentCell += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === '\t' && !inQuotes) {
            currentRow.push(cleanText(currentCell));
            currentCell = "";
        } else if (ch === '\n' && !inQuotes) {
            currentRow.push(cleanText(currentCell));
            if (currentRow.some(c => c !== "")) {
                rows.push(currentRow);
            }
            currentRow = [];
            currentCell = "";
        } else if ((ch === '\n' || ch === '\r') && inQuotes) {
            if (!currentCell.endsWith(' ')) {
                currentCell += ' ';
            }
        } else {
            currentCell += ch;
        }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
        currentRow.push(cleanText(currentCell));
        if (currentRow.some(c => c !== "")) {
            rows.push(currentRow);
        }
    }

    return rows;
}

function processOrders() {
    const rawText = document.getElementById('rawInputData');
    const previewBox = document.getElementById('previewBox');

    if (!rawText || !rawText.value.trim()) {
        if (previewBox) previewBox.textContent = "尚未貼上資料，請在上方文字框貼上試算表內容。";
        generatedReceipts = [];
        return;
    }

    const rows = parseTSVWithQuotedNewlines(rawText.value);
    let orders = new Map();
    let currentOrderKey = "";
    let currentDisplayOrderNo = "";

    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const isInvalidToken = (v) => {
        if (!v) return true;
        return /^(FALSE|TRUE|₫|💀|←.*)$/i.test(v);
    };

    rows.forEach(row => {
        let orderNo = (row[1] || "").trim();        // B 欄：訂單編號
        let contactRaw = (row[3] || "").trim();     // D 欄：聯絡人
        let extraInfo = (row[4] || "").trim();      // E 欄：附加資訊
        let logisticsRaw = (row[6] || "").trim();   // G 欄：物流
        let addressMemoRaw = (row[7] || "").trim(); // H 欄：物流碼
        let itemName = (row[8] || "").trim();       // I 欄：商品名稱
        let quantity = (row[9] || "").trim();       // J 欄：數量
        let totalAmount = (row[12] || "").trim();   // M 欄：總金額

        const hasValidContact = !isInvalidToken(contactRaw) && contactRaw.length < 20;

        if (!isInvalidToken(orderNo)) {
            currentDisplayOrderNo = orderNo;

            // 若單號與上一筆相同，但出現了不同的有效聯絡人，視為不同訂單，避免撞號合併
            if (
                currentOrderKey &&
                orders.has(currentOrderKey) &&
                hasValidContact &&
                orders.get(currentOrderKey).rawContact &&
                orders.get(currentOrderKey).rawContact !== contactRaw
            ) {
                currentOrderKey = `${orderNo}__${contactRaw}__${rows.indexOf(row)}`;
            } else {
                currentOrderKey = orderNo;
            }
        }

        if (!currentOrderKey) return;

        let contact = "未命名";
        if (hasValidContact) {
            contact = contactRaw;
            if (!isInvalidToken(extraInfo)) {
                contact += `(${extraInfo})`;
            }
        }

        let logistics = !isInvalidToken(logisticsRaw) ? logisticsRaw : "";
        let addressMemo = !isInvalidToken(addressMemoRaw) ? addressMemoRaw : "";
        let foundMemo = "";

        if (logisticsRaw.includes("➤")) {
            let parts = logisticsRaw.split("➤");
            logistics = isInvalidToken(parts[0].trim()) ? "" : parts[0].trim();
            if (parts[1] && parts[1].trim() !== "") {
                foundMemo = parts[1].trim();
            }
        }

        if (addressMemoRaw.includes("➤")) {
            let parts = addressMemoRaw.split("➤");
            addressMemo = isInvalidToken(parts[0].trim()) ? "" : parts[0].trim();
            if (parts[1] && parts[1].trim() !== "") {
                let memoCandidate = parts[1].trim();
                foundMemo = foundMemo ? foundMemo + " " + memoCandidate : memoCandidate;
            }
        }

        let cleanTotal = totalAmount.replace(/[$,\s]/g, '');
        let validTotal = (cleanTotal !== "" && !isNaN(cleanTotal)) ? cleanTotal : "";

        if (!orders.has(currentOrderKey)) {
            orders.set(currentOrderKey, {
                date: formattedDate,
                orderNo: currentDisplayOrderNo,
                rawContact: hasValidContact ? contactRaw : "",
                contact: contact,
                logistics: logistics || "超商寄送",
                addressMemo: addressMemo || "無物流碼",
                memo: foundMemo,
                totalAmount: validTotal || "0",
                items: []
            });
        } else {
            let existing = orders.get(currentOrderKey);
            if (hasValidContact && !existing.rawContact) {
                existing.rawContact = contactRaw;
                existing.contact = contact;
            }
            if (logistics) existing.logistics = logistics;
            if (addressMemo) existing.addressMemo = addressMemo;
            if (foundMemo && !existing.memo.includes(foundMemo)) {
                existing.memo = existing.memo ? existing.memo + " " + foundMemo : foundMemo;
            }
            if (validTotal && existing.totalAmount === "0") {
                existing.totalAmount = validTotal;
            }
        }

        let cleanQty = quantity.replace(/[,\s]/g, '');
        let validQty = (cleanQty !== "" && !isNaN(cleanQty)) ? cleanQty : "";
        let existing = orders.get(currentOrderKey);

        if (!isInvalidToken(itemName)) {
            let cleanName = itemName;
            let codeMatch = cleanName.match(/^(.*?)(\d{8,})$/);
            if (codeMatch) {
                cleanName = codeMatch[1].trim();
            }

            existing.items.push({
                name: cleanName,
                qty: validQty
            });
        }
    });

    generatedReceipts = [];
    let previewHtml = "";

    orders.forEach(ord => {
        let mainReceipt = 
`━━━━━━━━━━━━━━━━
姓名：${ord.contact}
訂編：${ord.orderNo}
-----------------------------
寄送方式：${ord.logistics}
物流碼：${ord.addressMemo}
━━━━━━━━━━━━━━━━\n`;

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
`-----------------------------
總金額：$${ord.totalAmount}
━━━━━━━━━━━━━━━━
出單日期：${ord.date}`;

        generatedReceipts.push({ type: 'main', content: mainReceipt });
        previewHtml += mainReceipt + "\n\n================ [ 主單裁切處 ] ================\n\n";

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
    });

    if (previewBox) {
        previewBox.textContent = previewHtml;
    }
}

/**
 * 透過系統預設列印視窗批次送出（80mm 紙張 / 72mm 可印寬度 / 置中排版 / 16px 字體）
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
                    size: 80mm auto;
                    margin: 0;
                }
                body { 
                    font-family: monospace; 
                    font-size: 16px; 
                    font-weight: bold;
                    line-height: 1.35; 
                    width: 80mm;
                    max-width: 80mm;
                    margin: 0 auto; 
                    padding: 0; 
                    box-sizing: border-box;
                }
                pre { 
                    white-space: pre-wrap; 
                    margin: 0; 
                    width: 100%;
                    max-width: 100%;
                    word-break: normal;
                    overflow-wrap: anywhere;
                }
                .receipt-box {
                    page-break-after: always;
                    margin: 0 auto 10px auto;
                    width: 72mm;
                    max-width: 72mm;
                    box-sizing: border-box;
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

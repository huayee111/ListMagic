function parseTSVWithQuotedNewlines(rawStr) {
    const text = rawStr.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rows = [];
    let currentRow = [];
    let currentCell = "";
    let inQuotes = false;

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
            currentRow.push(currentCell.replace(/[\u00A0\u3000]/g, ' ').replace(/\s+/g, ' ').trim());
            currentCell = "";
        } else if (ch === '\n' && !inQuotes) {
            currentRow.push(currentCell.replace(/[\u00A0\u3000]/g, ' ').replace(/\s+/g, ' ').trim());
            currentCell = "";

            const nonEmptyCount = currentRow.filter(c => c !== "").length;
            const hasOrderNo = currentRow[1] && currentRow[1].trim().length >= 5;

            // 若不是明確的新訂單列且只是零碎折行，併回上一列避免產生假單
            if (!hasOrderNo && nonEmptyCount > 0 && nonEmptyCount <= 4 && rows.length > 0) {
                let prevRow = rows[rows.length - 1];
                currentRow.forEach((cellVal, idx) => {
                    if (cellVal !== "") {
                        prevRow[idx] = prevRow[idx] ? (prevRow[idx] + " " + cellVal).trim() : cellVal;
                    }
                });
            } else if (nonEmptyCount > 0) {
                rows.push(currentRow);
            }

            currentRow = [];
        } else if ((ch === '\n' || ch === '\r') && inQuotes) {
            if (!currentCell.endsWith(' ')) {
                currentCell += ' ';
            }
        } else {
            currentCell += ch;
        }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
        currentRow.push(currentCell.replace(/[\u00A0\u3000]/g, ' ').replace(/\s+/g, ' ').trim());
        const nonEmptyCount = currentRow.filter(c => c !== "").length;
        const hasOrderNo = currentRow[1] && currentRow[1].trim().length >= 5;

        if (!hasOrderNo && nonEmptyCount > 0 && nonEmptyCount <= 4 && rows.length > 0) {
            let prevRow = rows[rows.length - 1];
            currentRow.forEach((cellVal, idx) => {
                if (cellVal !== "") {
                    prevRow[idx] = prevRow[idx] ? (prevRow[idx] + " " + cellVal).trim() : cellVal;
                }
            });
        } else if (nonEmptyCount > 0) {
            rows.push(currentRow);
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

    const rows = parseTSVWithQuotedNewlines(rawText.value);
    let orders = new Map();
    let currentOrderNo = "";

    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const cleanCell = (val) => val ? val.replace(/[\u00A0\u3000]/g, ' ').replace(/\s+/g, ' ').trim() : "";

    const isInvalidToken = (val) => {
        const cleaned = cleanCell(val);
        if (!cleaned) return true;
        return /^(FALSE|TRUE|₫|💀|←.*)$/i.test(cleaned);
    };

    rows.forEach(row => {
        let orderNo = cleanCell(row[1]);        // B 欄：訂單編號
        let contactRaw = cleanCell(row[3]);     // D 欄：聯絡人
        let extraInfo = cleanCell(row[4]);      // E 欄：附加資訊
        let logisticsRaw = cleanCell(row[6]);   // G 欄：物流
        let addressMemoRaw = cleanCell(row[7]); // H 欄：物流碼
        let itemName = cleanCell(row[8]);       // I 欄：商品名稱
        let quantity = cleanCell(row[9]);       // J 欄：數量
        let totalAmount = cleanCell(row[12]);   // M 欄：總金額

        if (!isInvalidToken(orderNo)) {
            currentOrderNo = orderNo;
        }

        if (!currentOrderNo) return;

        let contact = "未命名";
        if (!isInvalidToken(contactRaw) && contactRaw.length < 15) {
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
            logistics = isInvalidToken(parts[0]) ? "" : cleanCell(parts[0]);
            if (parts[1] && cleanCell(parts[1]) !== "") {
                foundMemo = cleanCell(parts[1]);
            }
        }

        if (addressMemoRaw.includes("➤")) {
            let parts = addressMemoRaw.split("➤");
            addressMemo = isInvalidToken(parts[0]) ? "" : cleanCell(parts[0]);
            if (parts[1] && cleanCell(parts[1]) !== "") {
                let memoCandidate = cleanCell(parts[1]);
                foundMemo = foundMemo ? foundMemo + " " + memoCandidate : memoCandidate;
            }
        }

        let cleanTotal = totalAmount.replace(/[$,\s]/g, '');
        let validTotal = (cleanTotal !== "" && !isNaN(cleanTotal)) ? cleanTotal : "";

        if (!orders.has(currentOrderNo)) {
            orders.set(currentOrderNo, {
                date: formattedDate,
                orderNo: currentOrderNo,
                contact: contact,
                logistics: logistics || "超商寄送",
                addressMemo: addressMemo || "無物流碼",
                memo: foundMemo,
                totalAmount: validTotal || "0",
                items: []
            });
        } else {
            let existing = orders.get(currentOrderNo);
            if (!isInvalidToken(contactRaw) && contactRaw.length < 15) {
                existing.contact = contact;
            }
            if (logistics) existing.logistics = logistics;
            if (addressMemo) existing.addressMemo = addressMemo;
            if (foundMemo && !existing.memo.includes(foundMemo)) {
                existing.memo = existing.memo ? existing.memo + " " + foundMemo : foundMemo;
            }
            if (validTotal) {
                existing.totalAmount = validTotal;
            }
        }

        let cleanQty = quantity.replace(/[,\s]/g, '');
        let validQty = (cleanQty !== "" && !isNaN(cleanQty)) ? cleanQty : "";
        let existing = orders.get(currentOrderNo);

        if (!isInvalidToken(itemName)) {
            let cleanName = itemName;
            let codeMatch = cleanName.match(/^(.*?)(\d{8,})$/);
            if (codeMatch) {
                cleanName = codeMatch[1].trim();
            }

            let exists = existing.items.some(i => i.name === cleanName && i.qty === validQty);
            if (!exists) {
                existing.items.push({
                    name: cleanName,
                    qty: validQty
                });
            }
        } else if (validQty && existing.items.length > 0) {
            // 若前一品項因跳行暫時沒抓到數量，補回最近一筆缺數量的品項
            for (let k = existing.items.length - 1; k >= 0; k--) {
                if (!existing.items[k].qty) {
                    existing.items[k].qty = validQty;
                    break;
                }
            }
        }
    });

    generatedReceipts = [];
    let previewHtml = "";

    orders.forEach(ord => {
        let mainReceipt = 
`━━━━━━━━━━━━━
姓名：${ord.contact}
訂編：${ord.orderNo}
-----------------------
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
`-----------------------
總金額：$${ord.totalAmount}
━━━━━━━━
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

    previewBox.textContent = previewHtml;
}

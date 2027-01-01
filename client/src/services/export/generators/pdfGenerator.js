import { Platform } from 'react-native';
import * as Print from 'expo-print';
import { CATEGORIES } from '../../../constants/categories';
import { formatDate, formatTime, formatProperDate } from '../../../utils/formatDate';
import { formatCurrency } from '../../../utils/formatCurrency';
import FinancialCalculationEngine from '../../financial/FinancialCalculationEngine';

export const generatePDF = async (
  transactions,
  summaryInput,
  options,
  currency = 'INR',
  budgets = []
) => {
  // ---------------------------------------------------------------------------
  // 1. Single Source of Truth: Compute via FinancialCalculationEngine
  // ---------------------------------------------------------------------------
  const summary = FinancialCalculationEngine.computeSummary(transactions);

  const expenses = transactions.filter((t) => t.type === 'expense');
  const incomes = transactions.filter((t) => t.type === 'income');

  const totalExpenses = summary.totalExpense;
  const totalIncomeVal = summary.totalIncome;
  const netBalance = summary.netBalance;
  const savingsRate = summary.savingsRate.toFixed(1);

  const highestCatObj = summary.topCategory;
  const highestCategory = highestCatObj
    ? CATEGORIES.find((c) => c.id === highestCatObj.category) || { label: highestCatObj.category, emoji: '🛍️' }
    : null;
  const highestCatPct = highestCatObj ? highestCatObj.percentage.toFixed(1) : '0.0';

  const largestExpenseTx =
    expenses.length > 0
      ? expenses.reduce(
          (max, tx) => ((tx.amount || 0) > (max.amount || 0) ? tx : max),
          expenses[0]
        )
      : null;

  const currentFormattedDate = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // ---------------------------------------------------------------------------
  // 2. Dynamic Sections HTML Generation
  // ---------------------------------------------------------------------------

  // A. Executive Summary KPI Grid
  const showSummary = options.summary !== false;
  const summarySectionMarkup = showSummary
    ? `
      <div class="section summary-section">
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">TOTAL INCOME</div>
            <div class="kpi-value income-val">+${formatCurrency(summary.totalIncome, currency)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">TOTAL EXPENSES</div>
            <div class="kpi-value expense-val">-${formatCurrency(summary.totalExpense, currency)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">NET BALANCE</div>
            <div class="kpi-value ${netBalance >= 0 ? 'net-pos' : 'net-neg'}">
              ${netBalance >= 0 ? '+' : ''}${formatCurrency(netBalance, currency)}
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">SAVINGS RATE</div>
            <div class="kpi-value accent-val">${savingsRate}%</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">TRANSACTIONS</div>
            <div class="kpi-value neutral-val">${summary.transactionCount}</div>
          </div>
        </div>
      </div>
    `
    : '';

  // B. Spending Breakdown Table & Distribution Bars
  const showCharts = options.charts !== false;
  const categoryBreakdownMarkup =
    showCharts && summary.categoryBreakdown.length > 0
      ? `
      <div class="section">
        <div class="section-title">Spending Breakdown</div>
        
        ${
          highestCategory
            ? `
            <div class="insight-banner">
              <span class="badge">Largest Category</span>
              <span><strong>${highestCategory.label}</strong> accounted for <strong>${highestCatPct}%</strong> of total expenses (${formatCurrency(
                highestCatObj ? highestCatObj.amount : 0,
                currency
              )}).</span>
            </div>
            `
            : ''
        }

        <table class="breakdown-table">
          <thead>
            <tr>
              <th style="width: 30%;">Category</th>
              <th style="width: 25%; text-align: right;">Amount</th>
              <th style="width: 20%; text-align: right;">Share</th>
              <th style="width: 25%;">Distribution</th>
            </tr>
          </thead>
          <tbody>
            ${summary.categoryBreakdown
              .map((item) => {
                const cat = CATEGORIES.find((c) => c.id === item.category);
                const amount = item.amount;
                const pct = item.percentage.toFixed(1);
                const color = cat ? cat.color : '#4F46E5';
                return `
                <tr>
                  <td>
                    <span class="cat-emoji">${cat ? cat.emoji : '✨'}</span>
                    <strong>${cat ? cat.label : item.category}</strong>
                  </td>
                  <td style="text-align: right; font-weight: 600;">${formatCurrency(
                    amount,
                    currency
                  )}</td>
                  <td style="text-align: right; color: #6B7280;">${pct}%</td>
                  <td>
                    <div class="bar-bg">
                      <div class="bar-fill" style="width: ${pct}%; background-color: ${color};"></div>
                    </div>
                  </td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : '';

  // C. Fynn Insights
  const fynnInsightsList = [];
  if (summary.totalIncome > 0 && netBalance > 0) {
    fynnInsightsList.push(
      `<strong>Spending Trend:</strong> You maintained a positive net savings rate of ${savingsRate}% over this evaluation period.`
    );
  } else if (netBalance < 0) {
    fynnInsightsList.push(
      `<strong>Spending Trend:</strong> Total expenditure exceeded total income. Consider auditing non-essential spending categories.`
    );
  }

  if (highestCategory) {
    fynnInsightsList.push(
      `<strong>Highest Spending Category:</strong> Expenses in <strong>${highestCategory.label}</strong> constituted ${highestCatPct}% of your outlay.`
    );
  }

  if (largestExpenseTx) {
    fynnInsightsList.push(
      `<strong>Notable Observation:</strong> The single largest individual item was <strong>${
        largestExpenseTx.title || highestCategory?.label || 'Transaction'
      }</strong> (${formatCurrency(largestExpenseTx.amount, currency)}).`
    );
  }

  if (budgets.length > 0) {
    let overBudgetCount = 0;
    budgets.forEach((b) => {
      const spent = expenses
        .filter((tx) => tx.category === b.category)
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      if (spent > b.limit) overBudgetCount++;
    });
    if (overBudgetCount > 0) {
      fynnInsightsList.push(
        `<strong>Recommendations:</strong> ${overBudgetCount} budget category limit(s) were exceeded. Review allocation caps for next period.`
      );
    } else {
      fynnInsightsList.push(
        `<strong>Recommendations:</strong> All spending remained within set budget category limits.`
      );
    }
  }

  const fynnInsightsMarkup =
    showCharts && fynnInsightsList.length > 0
      ? `
      <div class="section">
        <div class="section-title">Fynn Insights</div>
        <div class="insights-box">
          ${fynnInsightsList
            .map(
              (item) => `
            <div class="insight-bullet">
              <span class="bullet-dot">•</span>
              <div class="bullet-text">${item}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
      : '';

  // D. Structured Transactions Table
  const showTransactions = options.transactions !== false;
  const transactionsTableMarkup = showTransactions
    ? `
      <div class="section">
        <div class="section-title">Transactions</div>
        <table class="tx-table">
          <thead>
            <tr>
              <th style="width: 18%;">Date</th>
              <th style="width: 42%;">Title / Description</th>
              <th style="width: 22%;">Category</th>
              <th style="width: 18%; text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${transactions
              .map((tx) => {
                const isExpense = tx.type === 'expense';
                const cat = isExpense
                  ? CATEGORIES.find((c) => c.id === tx.category)
                  : null;
                const catLabel = isExpense
                  ? cat
                    ? cat.label
                    : 'Expense'
                  : 'Income';
                const emoji = isExpense ? (cat ? cat.emoji : '🛍️') : '💰';
                const dateFormatted = formatProperDate(tx.date);
                const titleStr = tx.title || tx.sourceName || 'Transaction';

                return `
                <tr>
                  <td class="tx-date">${dateFormatted}</td>
                  <td class="tx-title">
                    <div>${titleStr}</div>
                    ${
                      tx.notes && options.notes !== false
                        ? `<div class="tx-notes">${tx.notes}</div>`
                        : ''
                    }
                  </td>
                  <td class="tx-cat">
                    <span style="margin-right: 4px;">${emoji}</span> ${catLabel}
                  </td>
                  <td class="tx-amount ${isExpense ? 'exp-amount' : 'inc-amount'}">
                    ${isExpense ? '-' : '+'}${formatCurrency(tx.amount, currency)}
                  </td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `
    : '';

  // ---------------------------------------------------------------------------
  // 3. Assemble Master Printable HTML Template
  // ---------------------------------------------------------------------------

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Fyno Financial Report</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 16mm 14mm 18mm 14mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #111827;
            background-color: #ffffff;
            margin: 0;
            padding: 0;
            font-size: 12px;
            line-height: 1.5;
            -webkit-print-color-adjust: exact;
          }

          /* Header / Cover Block */
          .report-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            padding-bottom: 16px;
            border-bottom: 2px solid #111827;
            margin-bottom: 24px;
          }

          .brand-logo {
            font-size: 20px;
            font-weight: 900;
            letter-spacing: 3px;
            color: #111827;
          }

          .report-title {
            font-size: 22px;
            font-weight: 700;
            color: #111827;
            margin-top: 4px;
            margin-bottom: 2px;
          }

          .report-subtitle {
            font-size: 13px;
            color: #4F46E5;
            font-weight: 600;
          }

          .meta-block {
            text-align: right;
            font-size: 11px;
            color: #6B7280;
            line-height: 1.6;
          }

          .meta-value {
            color: #111827;
            font-weight: 600;
          }

          /* Section Blocks */
          .section {
            margin-bottom: 24px;
            page-break-inside: avoid;
          }

          .section-title {
            font-size: 14px;
            font-weight: 700;
            color: #111827;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            padding-bottom: 8px;
            border-bottom: 1px solid #E5E7EB;
            margin-bottom: 14px;
          }

          /* Executive Summary KPI Grid */
          .kpi-grid {
            display: flex;
            gap: 10px;
          }

          .kpi-card {
            flex: 1;
            padding: 12px 10px;
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            background-color: #F9FAFB;
          }

          .kpi-label {
            font-size: 9px;
            font-weight: 700;
            color: #6B7280;
            letter-spacing: 0.8px;
            margin-bottom: 4px;
          }

          .kpi-value {
            font-size: 15px;
            font-weight: 800;
            letter-spacing: -0.2px;
          }

          .income-val { color: #059669; }
          .expense-val { color: #DC2626; }
          .net-pos { color: #111827; }
          .net-neg { color: #DC2626; }
          .accent-val { color: #4F46E5; }
          .neutral-val { color: #111827; }

          /* Insight Banner */
          .insight-banner {
            display: flex;
            align-items: center;
            padding: 10px 14px;
            background-color: #F3F4F6;
            border-left: 3px solid #4F46E5;
            border-radius: 4px;
            margin-bottom: 16px;
            font-size: 12px;
            color: #374151;
            gap: 10px;
          }

          .badge {
            background-color: #4F46E5;
            color: #ffffff;
            font-size: 10px;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          /* Tables */
          .breakdown-table, .tx-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }

          .breakdown-table th, .tx-table th {
            text-align: left;
            font-size: 10px;
            font-weight: 700;
            color: #6B7280;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            padding: 8px 10px;
            border-bottom: 1.5px solid #E5E7EB;
            background-color: #F9FAFB;
          }

          thead {
            display: table-header-group;
          }

          tr {
            page-break-inside: avoid;
          }

          .breakdown-table td, .tx-table td {
            padding: 10px;
            border-bottom: 1px solid #F3F4F6;
            vertical-align: middle;
          }

          .cat-emoji {
            font-size: 14px;
            margin-right: 6px;
          }

          .bar-bg {
            height: 6px;
            width: 100%;
            background-color: #E5E7EB;
            border-radius: 3px;
            overflow: hidden;
          }

          .bar-fill {
            height: 100%;
            border-radius: 3px;
          }

          /* Fynn Insights Box */
          .insights-box {
            background-color: #F9FAFB;
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            padding: 14px 16px;
          }

          .insight-bullet {
            display: flex;
            align-items: flex-start;
            margin-bottom: 10px;
          }

          .insight-bullet:last-child {
            margin-bottom: 0;
          }

          .bullet-dot {
            color: #4F46E5;
            font-size: 16px;
            line-height: 1;
            margin-right: 10px;
          }

          .bullet-text {
            color: #374151;
            font-size: 12px;
            line-height: 1.6;
          }

          /* Transactions Table Styles */
          .tx-date {
            color: #6B7280;
            white-space: nowrap;
          }

          .tx-title {
            font-weight: 600;
            color: #111827;
          }

          .tx-notes {
            font-size: 10px;
            color: #9CA3AF;
            margin-top: 2px;
            font-weight: 400;
          }

          .tx-cat {
            color: #4B5563;
          }

          .tx-amount {
            font-weight: 700;
            text-align: right;
            white-space: nowrap;
          }

          .exp-amount { color: #111827; }
          .inc-amount { color: #059669; }

          /* Footer */
          .report-footer {
            margin-top: 40px;
            padding-top: 12px;
            border-top: 1px solid #E5E7EB;
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            color: #9CA3AF;
          }
        </style>
      </head>
      <body>

        <!-- Header / Title -->
        <div class="report-header">
          <div>
            <div class="brand-logo">FYNO</div>
            <div class="report-title">Financial Report</div>
            <div class="report-subtitle">${summary.dateRangeString || 'Current Period'}</div>
          </div>
          <div class="meta-block">
            <div>Generated on: <span class="meta-value">${currentFormattedDate}</span></div>
            <div>Statement ID: <span class="meta-value">FY-${Math.floor(100000 + Math.random() * 900000)}</span></div>
            <div>Currency: <span class="meta-value">${currency}</span></div>
          </div>
        </div>

        <!-- Executive Summary KPI Cards -->
        ${summarySectionMarkup}

        <!-- Spending Breakdown & Distribution -->
        ${categoryBreakdownMarkup}

        <!-- Fynn Insights -->
        ${fynnInsightsMarkup}

        <!-- Transactions List -->
        ${transactionsTableMarkup}

        <!-- Footer -->
        <div class="report-footer">
          <div>Generated by Fyno Financial Intelligence Engine</div>
          <div>Official Financial Statement • Confidential</div>
          <div>v1.0.0</div>
        </div>

      </body>
    </html>
  `;

  // Web Platform Handling: Trigger browser print dialog
  if (Platform.OS === 'web') {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
    return 'web-print';
  }

  // Mobile Platform Handling: Generate PDF via expo-print
  const { uri } = await Print.printToFileAsync({
    html: htmlContent,
    base64: false,
  });

  return uri;
};

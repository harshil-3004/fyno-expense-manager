/**
 * Financial Health Scoring Engine
 * Modular, weighted scoring module that calculates a financial health index (0-100)
 * based on customizable weighted factors.
 */

// Define factor evaluators
const factors = [
  {
    name: 'savingsRate',
    weight: 1.0, // Active primary indicator
    evaluate: ({ income = 0, expenses = 0 }) => {
      if (income <= 0) {
        // If no income, score is 0 unless they have no expenses
        return expenses <= 0 ? 50 : 0;
      }
      
      const netSavings = income - expenses;
      const rate = netSavings / income;

      if (rate >= 0.40) return 100;
      if (rate >= 0.30) return 85 + ((rate - 0.30) / 0.10) * 15; // 85 to 100
      if (rate >= 0.15) return 60 + ((rate - 0.15) / 0.15) * 25; // 60 to 85
      if (rate >= 0.00) return 40 + (rate / 0.15) * 20;          // 40 to 60
      
      // Spent more than earned: score drops based on deficit ratio
      const deficitRatio = Math.abs(netSavings) / income;
      return Math.max(10, 40 - deficitRatio * 30); // 10 to 40
    },
    getAdvice: ({ income = 0, expenses = 0 }) => {
      if (income <= 0) return 'Add your income details to start calculating your monthly savings index.';
      const netSavings = income - expenses;
      const rate = netSavings / income;
      
      if (rate >= 0.30) return 'Your savings rate is strong! Keep expanding your automated investments.';
      if (rate >= 0.15) return 'Solid saving habits! You are on track for your planning goals.';
      if (rate >= 0.00) return 'Consider reviewing your recurring bills to find optimization areas.';
      return 'Your spending exceeds your income this period. Review quick actions to reduce expenses.';
    }
  },
  {
    name: 'budgetAdherence',
    weight: 0.0, // Stubbed for future activation
    evaluate: ({ budgets = [] }) => {
      if (budgets.length === 0) return 100;
      const safeBudgets = budgets.filter(b => b.status === 'Safe').length;
      return (safeBudgets / budgets.length) * 100;
    },
    getAdvice: () => 'Adhering to budget categories helps maintain a healthy safety cushion.'
  },
  {
    name: 'goalProgress',
    weight: 0.0, // Stubbed for future activation
    evaluate: ({ goals = [] }) => {
      if (goals.length === 0) return 100;
      const avgProgress = goals.reduce((sum, g) => {
        const target = g.targetAmount || 1;
        const current = g.currentAmount || 0;
        return sum + Math.min(current / target, 1);
      }, 0) / goals.length;
      return avgProgress * 100;
    },
    getAdvice: () => 'Consistently funding your savings goals accelerates long-term wealth growth.'
  }
];

export const calculateFinancialHealthScore = ({ income = 0, expenses = 0, budgets = [], goals = [] }) => {
  let totalWeight = 0;
  let weightedScoreSum = 0;
  const diagnostics = [];

  factors.forEach(factor => {
    if (factor.weight > 0) {
      const factorScore = factor.evaluate({ income, expenses, budgets, goals });
      weightedScoreSum += factorScore * factor.weight;
      totalWeight += factor.weight;
      diagnostics.push({
        factorName: factor.name,
        score: Math.round(factorScore),
        advice: factor.getAdvice({ income, expenses, budgets, goals })
      });
    }
  });

  const finalScore = totalWeight > 0 ? Math.round(weightedScoreSum / totalWeight) : 0;

  // Determine rating label and corresponding theme accent colors
  let rating = 'Average';
  let ratingColor = '#F59E0B'; // Amber
  let explanation = 'Consider reviewing your bills to find optimization areas.';

  if (finalScore >= 85) {
    rating = 'Excellent';
    ratingColor = '#10B981'; // Emerald Green
    explanation = diagnostics[0]?.advice || 'Your financial health is in top shape! Keep up the excellent work.';
  } else if (finalScore >= 65) {
    rating = 'Good';
    ratingColor = '#10B981'; // Mint Green
    explanation = diagnostics[0]?.advice || 'Solid habits! You are successfully building savings.';
  } else if (finalScore >= 40) {
    rating = 'Average';
    ratingColor = '#F59E0B'; // Amber
    explanation = diagnostics[0]?.advice || 'You are saving, but there is room to optimize your spending.';
  } else {
    rating = 'Needs Attention';
    ratingColor = '#EF4444'; // Rose Red
    explanation = diagnostics[0]?.advice || 'Your expenses exceed income. Review categories to optimize budgets.';
  }

  return {
    score: finalScore,
    rating,
    ratingColor,
    explanation,
    diagnostics
  };
};

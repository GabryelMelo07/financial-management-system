export type Page = "dashboard" | "transactions" | "reports";

export type TransactionType = 'income' | 'expense';
export type CategoryType = TransactionType;
export type PaymentMethod = 'pix' | 'card' | 'cash';

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
}

export interface Pagination {
  total_pages: number;
  current_page: number;
  per_page: number;
  total_items: number;
}

export interface Differences {
  income_percent_change: number;
  expense_percent_change: number;
  net_profit_percent_change: number;
  profit_margin_percent_change: number;
  income_count_percent_change?: number;
  average_ticket_percent_change?: number;
}

export interface Transaction {
  id: number;
  amount: number;
  transaction_type: TransactionType;
  payment_method: PaymentMethod;
  description: string;
  transaction_date: string;
  category: Category;
}

export interface TransactionsSummary {
  type: string;
  start_date: string;
  end_date: string;
  total_income: number;
  total_expense: number;
  net_profit: number;
  profit_margin: number;
  profit_margin_percent: number;
  differences?: Differences;
  // Só no resumo mensal:
  /** Mês em andamento: comparações feitas só até este dia nos meses de referência (null = meses inteiros). */
  comparison_until_day?: number | null;
  income_count?: number;
  average_ticket?: number;
  previous_month?: PeriodTotals;
  last_year?: PeriodTotals & { differences: Pick<Differences, 'income_percent_change' | 'expense_percent_change' | 'net_profit_percent_change'> };
  top_expenses?: Transaction[];
}

export interface PeriodTotals {
  start_date: string;
  total_income: number;
  total_expense: number;
  net_profit: number;
}

interface MonthlyChartData {
  [day: string]: {
    incomes: number;
    expenses: number;
  };
}

interface AnnualChartData {
  [month: string]: {
    incomes: number;
    expenses: number;
  };
}

interface IncomesPieChartData {
  [category: string]: number;
}

interface ExpensesPieChartData {
  [category: string]: number;
}

export interface ChartsData {
  monthlyChart: MonthlyChartData;
  annualChart: AnnualChartData;
  incomesPieChart: IncomesPieChartData;
  expensesPieChart: ExpensesPieChartData;
}

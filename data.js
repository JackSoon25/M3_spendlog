  // SpendLog — Data Layer
// Handles data model, state management, CRUD operations.
// No DOM manipulation here.


// JSONBIN param
const API_KEY = "$2a$10$bXLw5Nugex2TMhBV3b4ptu375xR2/sm4c2aodOc97NOe1XR2Ot8TS";  
const BIN_ID = "6a017acb250b1311c331d8ec";  
const API_BASE_URL = "https://api.jsonbin.io/v3";

// State definitation
const state = {
  expenses: [],
  budget: 2000,
};

//  Seed Sample Data : adopt async appraoch and await for data loadnig
async function seedSampleData() {
  const response = await axios.get(`${API_BASE_URL}/b/${BIN_ID}/latest`);
  state.expenses = response.data.record;
}

//  Save data to JSONBIN
async function saveDataToJsonBin() {
  const response = await axios.put(`${API_BASE_URL}/b/${BIN_ID}`, 
    state.expenses,
    {headers : {'X-Master-Key': API_KEY}}
  );
}

// CRUD = Create
async function createExpense({ amount, category, note, date }) {
  const expense = {
    id: crypto.randomUUID(),
    amount: Math.round(parseFloat(amount) * 100) / 100,
    category,
    note,
    date: date || new Date().toISOString().split('T')[0],
  };

  state.expenses.unshift(expense);
  await saveDataToJsonBin();
  // return expense;
}

//   CRUD — Read (queries)
function getAllExpenses() {
  return [...state.expenses];  // return a copy
}

// Get expenses for the current month
function getMonthTotal() {
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return state.expenses
    .filter(e => e.date && e.date.startsWith(prefix))
    .reduce((sum, e) => sum + e.amount, 0);
}

//   CRUD — Update, using SweetAlert2 for update
async function updateExpense(id, fields) {
  const idx = state.expenses.findIndex(e => e.id === id);
  if (idx === -1) return null;
  state.expenses[idx] = {
    ...state.expenses[idx],
    ...fields,
    amount: fields.amount !== undefined ? Math.round(parseFloat(fields.amount) * 100) / 100 : state.expenses[idx].amount,
    date: fields.date !== undefined ? fields.date : state.expenses[idx].date,
  };
  await saveDataToJsonBin();
} 

//   CRUD — Delete, using SweetAlert2 for confirmation dialog
async function deleteExpense(id) {
  const result = await Swal.fire({
    title: "Are you sure?",
    text: "You won't be able to revert this!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, delete it!",
    cancelButtonText: "No, cancel!",
    reverseButtons: true
  });

  if (result.isConfirmed) {
    const before = state.expenses.length;
    state.expenses = state.expenses.filter(e => e.id !== id);
    await saveDataToJsonBin();
    return state.expenses.length < before;
  }

  return false;
}

//   Budget
function setBudget(monthlyLimit) {
  state.budget = parseFloat(monthlyLimit);
}

// Get the current budget settings
function getBudget() {
  return state.budget;
}

// Get budget progress for the current month
function getBudgetProgress() {
  const monthlyLimit = state.budget;
  if (!monthlyLimit) return null;
  const total = getMonthTotal();
  const pct = (total / monthlyLimit) * 100;
  return { total, limit: monthlyLimit, pct };
}

// Helpers Functions
function formatCurrency(n) {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency: 'SGD',
    minimumFractionDigits: 2,
  }).format(n);
}


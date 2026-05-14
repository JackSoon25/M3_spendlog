// SpendLog — Script Layer
// Handles all DOM events, input/output, and view rendering.
// Depends on data.js for all data operations.

// Initialize app
document.addEventListener('DOMContentLoaded', async function() {
  // Add expense button
  document.querySelector('#btn-add').addEventListener('click', addExpense);
  // Budget input
  document.querySelector('#budget-amount-input').addEventListener('change', onBudgetChange);
  // wait for data to load before initializing the app
  await seedSampleData();  
  
  renderAll();
});

// Expense Form — Add / Update

function addExpense() {
  const amountInput = document.querySelector('#input-amount');
  const catInput    = document.querySelector('#input-category');
  const noteInput   = document.querySelector('#input-note');
  const dateInput   = document.querySelector('#input-date');

  const rawAmount = parseFloat(amountInput.value);

  // basic validation, if no amount or a negative value is given. return early
  if (!rawAmount || rawAmount <= 0) {
    amountInput.focus();
    return;
  }

  createExpense({
    amount: rawAmount,
    category: catInput.value,
    note: noteInput.value,
    date: dateInput.value,
  });

  amountInput.value = '';
  noteInput.value = '';
  dateInput.value = '';
  renderAll();
}

//Expense — Delete
async function confirmDelete(id) {
  const deleted = await deleteExpense(id);
  if (deleted) renderAll();
}

//Expense — Update (pre-fill form).  Use SweekAlert2 for better UI/UX
function startEdit(id) {
  const exp = state.expenses.find(e => e.id === id);
  if (!exp) return;

  Swal.fire({
    title: 'Edit Expense',
    html: `
      <input type="number" id="swal-amount" class="swal2-input" placeholder="Amount" value="${exp.amount}" step="0.01">
      <select id="swal-category" class="swal2-input">
        <option value="food and dining" ${exp.category === 'food and dining' ? 'selected' : ''}>Food & Dining</option>
        <option value="transport" ${exp.category === 'transport' ? 'selected' : ''}>Transport</option>
        <option value="shopping" ${exp.category === 'shopping' ? 'selected' : ''}>Shopping</option>
        <option value="bills & utilities" ${exp.category === 'bills & utilities' ? 'selected' : ''}>Bills & Utilities</option>
        <option value="health" ${exp.category === 'health' ? 'selected' : ''}>Health</option>
        <option value="entertainment" ${exp.category === 'entertainment' ? 'selected' : ''}>Entertainment</option>
        <option value="other" ${exp.category === 'other' ? 'selected' : ''}>Other</option>
      </select>
      <input type="text" id="swal-note" class="swal2-input" placeholder="Note" value="${exp.note || ''}">
      <input type="date" id="swal-date" class="swal2-input" value="${exp.date}">
    `,
    showCancelButton: true,
    confirmButtonText: 'Save',
    preConfirm: () => {
      const amount = parseFloat(document.querySelector('#swal-amount').value);
      if (!amount || amount <= 0) {
        Swal.showValidationMessage('Please enter a valid amount');
        return false;
      }
      return {
        amount,
        category: document.querySelector('#swal-category').value,
        note: document.querySelector('#swal-note').value,
        date: document.querySelector('#swal-date').value,
      };
    }
  }).then(async (result) => {
    if (result.isConfirmed && result.value) {
      await updateExpense(id, result.value);
      renderAll();
    }
  });
}

// ============  RENDERING — All output to the DOM Functions below ===========
// call data.js helpers

//Render All
function renderAll() {
  renderHeader();
  renderExpenseList();
}

//Render Header + Budget Bar
function renderHeader() {
  const total = getMonthTotal();
  document.querySelector('#header-total').textContent = formatCurrency(total);

  // Set current month label
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
  const now = new Date();
  document.querySelector('#month-label').textContent = months[now.getMonth()];

  // Sync budget input
  document.querySelector('#budget-amount-input').value = state.budget;

  const progress = getBudgetProgress();
  const fill    = document.querySelector('#budget-fill');
  const warning = document.querySelector('#budget-warning');
  const pctLabel = document.querySelector('#budget-pct');

  if (progress) {
    const displayPct = Math.min(progress.pct, 100);
    fill.style.width = displayPct + '%';

    fill.className  = 'budget-fill ' + (progress.pct > 90 ? 'red' : progress.pct > 70 ? 'yellow' : 'green');
    pctLabel.textContent        = Math.round(progress.pct) + '% used';
    warning.classList.toggle('hidden', progress.pct <= 90);
    const warningText = document.querySelector('#budget-warning-text');
    if (warningText) {
      if (progress.pct > 100) {
        const overAmount = progress.total - progress.limit;
        warningText.textContent = 'Exceeded ' + formatCurrency(overAmount);
      } else {
        warningText.textContent = 'Approaching budget limit';
      }
    }

  } else {
    fill.style.width = '0%';
    pctLabel.textContent = 'No budget set';
    warning.classList.add('hidden');
  }
}

//Render Expense List
function renderExpenseList() {
  const list = document.querySelector('#expense-list');
  const expenses = getAllExpenses();

  // Clear existing list
  list.innerHTML = '';

  if (expenses.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-title">No expenses yet</div>
        <div class="empty-sub">Add your first expense above to start tracking</div>
      </div>`;
    return;
  }

  expenses.forEach(function(e) {
    // Build expense-item container
    const item = document.createElement('div');
    item.className = 'expense-item';
    item.dataset.id = e.id;

    // Amount
    const amount = document.createElement('div');
    amount.className = 'expense-amount';
    amount.textContent = formatCurrency(e.amount);

    // Info wrapper
    const info = document.createElement('div');
    info.className = 'expense-info';

    const category = document.createElement('div');
    category.className = 'expense-category';
    category.textContent = e.category;

    const note = document.createElement('div');
    note.className = 'expense-note';
    note.textContent = e.note || '—';

    const date = document.createElement('div');
    date.className = 'expense-date';
    date.textContent = e.date;

    info.appendChild(category);
    info.appendChild(note);
    info.appendChild(date);

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'expense-edit';
    editBtn.title = 'Edit';
    editBtn.addEventListener('click', function() {
      startEdit(e.id);
    });

    const editIcon = document.createElement('span');
    editIcon.className = 'material-icons';
    editIcon.textContent = 'edit';
    editBtn.appendChild(editIcon);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'expense-delete';
    deleteBtn.title = 'Delete';
    deleteBtn.addEventListener('click', function(evt) {
      evt.stopPropagation();
      confirmDelete(e.id);
    });

    const deleteIcon = document.createElement('span');
    deleteIcon.className = 'material-icons';
    deleteIcon.textContent = 'delete';
    deleteBtn.appendChild(deleteIcon);

    // Assemble
    item.appendChild(amount);
    item.appendChild(info);
    item.appendChild(editBtn);
    item.appendChild(deleteBtn);

    list.appendChild(item);
  });
}

function onBudgetChange() {
  const input = document.querySelector('#budget-amount-input');
  const value = parseFloat(input.value);
  if (value && value > 0) {
    setBudget(value);
    renderHeader();
  }
}

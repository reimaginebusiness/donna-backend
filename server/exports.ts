import { storage } from "./mongodb-adapter";
import { format } from "date-fns";

export interface ExportOptions {
  format: "csv" | "json" | "pdf";
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeDetails?: boolean;
}

export interface ExportData {
  filename: string;
  contentType: string;
  data: string | Buffer;
}

// Helper function to convert data to CSV format
function convertToCSV(data: any[], headers: string[]): string {
  const csvRows = [];
  
  // Add headers
  csvRows.push(headers.join(','));
  
  // Add data rows
  for (const row of data) {
    const values = headers.map(header => {
      const value = row[header];
      // Handle values that might contain commas or quotes
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value || '';
    });
    csvRows.push(values.join(','));
  }
  
  return csvRows.join('\n');
}

// Helper function to format currency
function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return `₹${num.toFixed(2)}`;
}

// Export cash flow report
export async function exportCashFlowReport(options: ExportOptions): Promise<ExportData> {
  const cashEntries = await storage.getCashEntries();
  
  // Filter by date range if provided
  let filteredEntries = cashEntries;
  if (options.dateRange) {
    filteredEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= options.dateRange!.start && entryDate <= options.dateRange!.end;
    });
  }
  
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
  
  if (options.format === 'csv') {
    const headers = ['Date', 'Type', 'Amount', 'Category', 'Tag', 'Description', 'Payment Method', 'Party/Supplier', 'Transfer From', 'Transfer To'];
    const csvData = filteredEntries.map(entry => ({
      Date: format(new Date(entry.date), 'yyyy-MM-dd'),
      Type: entry.type,
      Amount: formatCurrency(entry.amount),
      Category: entry.category,
      Tag: entry.tag || '',
      Description: entry.description || '',
      'Payment Method': entry.paymentMethod,
      'Party/Supplier': entry.customerSupplier || '',
      'Transfer From': entry.transferFrom || '',
      'Transfer To': entry.transferTo || ''
    }));
    
    return {
      filename: `cash-flow-report_${timestamp}.csv`,
      contentType: 'text/csv',
      data: convertToCSV(csvData, headers)
    };
  } else if (options.format === 'json') {
    const jsonData = {
      reportType: 'Cash Flow Report',
      generatedAt: new Date().toISOString(),
      dateRange: options.dateRange,
      summary: {
        totalEntries: filteredEntries.length,
        totalInflow: filteredEntries.filter(e => e.type === 'inflow').reduce((sum, e) => sum + parseFloat(e.amount), 0),
        totalOutflow: filteredEntries.filter(e => e.type === 'outflow').reduce((sum, e) => sum + parseFloat(e.amount), 0)
      },
      entries: filteredEntries
    };
    
    return {
      filename: `cash-flow-report_${timestamp}.json`,
      contentType: 'application/json',
      data: JSON.stringify(jsonData, null, 2)
    };
  }
  
  throw new Error('Unsupported export format');
}

// Export inventory report
export async function exportInventoryReport(options: ExportOptions): Promise<ExportData> {
  const [items, transactions] = await Promise.all([
    storage.getInventoryItems(),
    storage.getTransactions()
  ]);
  
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
  
  if (options.format === 'csv') {
    const headers = ['Item Name', 'Category', 'Current Stock', 'Unit', 'Min Stock', 'Max Stock', 'Unit Price', 'Stock Value', 'Status'];
    const csvData = items.map(item => {
      const stockValue = parseFloat(item.currentStock) * parseFloat(item.unitPrice);
      const status = parseFloat(item.currentStock) === 0 ? 'Out of Stock' : 
                    parseFloat(item.currentStock) <= parseFloat(item.minStock) ? 'Low Stock' : 'In Stock';
      
      return {
        'Item Name': item.name,
        Category: item.category,
        'Current Stock': item.currentStock,
        Unit: item.unit,
        'Min Stock': item.minStock,
        'Max Stock': item.maxStock,
        'Unit Price': formatCurrency(item.unitPrice),
        'Stock Value': formatCurrency(stockValue),
        Status: status
      };
    });
    
    return {
      filename: `inventory-report_${timestamp}.csv`,
      contentType: 'text/csv',
      data: convertToCSV(csvData, headers)
    };
  } else if (options.format === 'json') {
    const jsonData = {
      reportType: 'Inventory Report',
      generatedAt: new Date().toISOString(),
      summary: {
        totalItems: items.length,
        totalValue: items.reduce((sum, item) => sum + (parseFloat(item.currentStock) * parseFloat(item.unitPrice)), 0),
        lowStockItems: items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock)).length,
        outOfStockItems: items.filter(item => parseFloat(item.currentStock) === 0).length
      },
      items: items.map(item => ({
        ...item,
        stockValue: parseFloat(item.currentStock) * parseFloat(item.unitPrice),
        status: parseFloat(item.currentStock) === 0 ? 'Out of Stock' : 
                parseFloat(item.currentStock) <= parseFloat(item.minStock) ? 'Low Stock' : 'In Stock'
      }))
    };
    
    return {
      filename: `inventory-report_${timestamp}.json`,
      contentType: 'application/json',
      data: JSON.stringify(jsonData, null, 2)
    };
  }
  
  throw new Error('Unsupported export format');
}

// Export credit report
export async function exportCreditReport(options: ExportOptions): Promise<ExportData> {
  const creditEntries = await storage.getCreditEntries();
  
  // Filter by date range if provided
  let filteredEntries = creditEntries;
  if (options.dateRange) {
    filteredEntries = creditEntries.filter(entry => {
      const entryDate = new Date(entry.createdAt);
      return entryDate >= options.dateRange!.start && entryDate <= options.dateRange!.end;
    });
  }
  
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
  
  if (options.format === 'csv') {
    const headers = ['Date', 'Type', 'Amount', 'Customer/Supplier', 'Due Date', 'Status', 'Settlement Date', 'Settlement Amount', 'Description'];
    const csvData = filteredEntries.map(entry => ({
      Date: format(new Date(entry.createdAt), 'yyyy-MM-dd'),
      Type: entry.creditType,
      Amount: formatCurrency(entry.amount),
      'Customer/Supplier': entry.customerSupplier,
      'Due Date': entry.dueDate ? format(new Date(entry.dueDate), 'yyyy-MM-dd') : '',
      Status: entry.isSettled ? 'Settled' : 'Outstanding',
      'Settlement Date': entry.settlementDate ? format(new Date(entry.settlementDate), 'yyyy-MM-dd') : '',
      'Settlement Amount': entry.settlementAmount ? formatCurrency(entry.settlementAmount) : '',
      Description: entry.description
    }));
    
    return {
      filename: `credit-report_${timestamp}.csv`,
      contentType: 'text/csv',
      data: convertToCSV(csvData, headers)
    };
  } else if (options.format === 'json') {
    const outstanding = filteredEntries.filter(e => !e.isSettled);
    const settled = filteredEntries.filter(e => e.isSettled);
    
    const jsonData = {
      reportType: 'Credit Report',
      generatedAt: new Date().toISOString(),
      dateRange: options.dateRange,
      summary: {
        totalEntries: filteredEntries.length,
        outstandingReceivables: outstanding.filter(e => e.creditType === 'sale').reduce((sum, e) => sum + parseFloat(e.amount), 0),
        outstandingPayables: outstanding.filter(e => e.creditType === 'purchase').reduce((sum, e) => sum + parseFloat(e.amount), 0),
        settledAmount: settled.reduce((sum, e) => sum + parseFloat(e.settlementAmount || '0'), 0)
      },
      entries: filteredEntries
    };
    
    return {
      filename: `credit-report_${timestamp}.json`,
      contentType: 'application/json',
      data: JSON.stringify(jsonData, null, 2)
    };
  }
  
  throw new Error('Unsupported export format');
}

// Export comprehensive business report
export async function exportBusinessReport(options: ExportOptions): Promise<ExportData> {
  const [items, transactions, cashEntries, creditEntries] = await Promise.all([
    storage.getInventoryItems(),
    storage.getTransactions(),
    storage.getCashEntries(),
    storage.getCreditEntries()
  ]);
  
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
  
  // Calculate key metrics
  const totalInflow = cashEntries.filter(e => e.type === 'inflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalOutflow = cashEntries.filter(e => e.type === 'outflow').reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const netCashFlow = totalInflow - totalOutflow;
  
  const outstandingReceivables = creditEntries.filter(e => e.creditType === 'sale' && !e.isSettled).reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const outstandingPayables = creditEntries.filter(e => e.creditType === 'purchase' && !e.isSettled).reduce((sum, e) => sum + parseFloat(e.amount), 0);
  
  const inventoryValue = items.reduce((sum, item) => sum + (parseFloat(item.currentStock) * parseFloat(item.unitPrice)), 0);
  
  const businessData = {
    reportType: 'Comprehensive Business Report',
    generatedAt: new Date().toISOString(),
    dateRange: options.dateRange,
    summary: {
      cashFlow: {
        totalInflow,
        totalOutflow,
        netCashFlow,
        cashOnHand: netCashFlow
      },
      credit: {
        outstandingReceivables,
        outstandingPayables,
        netCredit: outstandingReceivables - outstandingPayables
      },
      inventory: {
        totalItems: items.length,
        totalValue: inventoryValue,
        lowStockItems: items.filter(item => parseFloat(item.currentStock) <= parseFloat(item.minStock)).length
      },
      transactions: {
        totalTransactions: transactions.length,
        stockIn: transactions.filter(t => t.type === 'in').length,
        stockOut: transactions.filter(t => t.type === 'out').length
      }
    }
  };
  
  if (options.format === 'json') {
    return {
      filename: `business-report_${timestamp}.json`,
      contentType: 'application/json',
      data: JSON.stringify(businessData, null, 2)
    };
  }
  
  throw new Error('Unsupported export format for business report');
}
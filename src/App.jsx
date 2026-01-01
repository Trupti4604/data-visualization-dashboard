import React, { useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, ScatterChart, Scatter, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Upload, Download, Settings, ChevronRight, Edit2, Check, X } from 'lucide-react';
import Papa from 'papaparse';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const CHART_TYPES = [
  { id: 'bar', name: 'Bar Chart', icon: '📊' },
  { id: 'line', name: 'Line Chart', icon: '📈' },
  { id: 'area', name: 'Area Chart', icon: '📉' },
  { id: 'pie', name: 'Pie Chart', icon: '🥧' },
  { id: 'scatter', name: 'Scatter Plot', icon: '⚫' },
];

export default function App() {
  const [data, setData] = useState(null);
  const [columns, setColumns] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [selectedCharts, setSelectedCharts] = useState({ bar: true, line: true, area: true, pie: true, scatter: true });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingColumn, setEditingColumn] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [selectedXAxis, setSelectedXAxis] = useState('');
  const [selectedYAxis, setSelectedYAxis] = useState('');

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    Papa.parse(file, {
      complete: (result) => {
        if (result.data?.length > 0) {
          const headers = result.data[0];
          const rows = result.data.slice(1).filter(row => row.some(cell => cell !== ''));
          const parsedData = rows.map(row => {
            const obj = {};
            headers.forEach((header, idx) => {
              const value = row[idx];
              obj[header] = isNaN(value) || value === '' ? value : Number(value);
            });
            return obj;
          });
          setData(parsedData);
          setColumns(headers);
          setSelectedXAxis(headers[0]);
          setSelectedYAxis(headers[1] || headers[0]);
        }
      },
      error: (err) => setError('Error parsing CSV: ' + err.message)
    });
  };

  const getNumericColumns = () => data?.length > 0 ? columns.filter(col => typeof data[0][col] === 'number') : [];
  const getCategoricalColumns = () => data?.length > 0 ? columns.filter(col => typeof data[0][col] === 'string') : [];

  const calculateStats = (column) => {
    if (!data || !column) return null;
    const values = data.map(d => d[column]).filter(v => typeof v === 'number');
    if (values.length === 0) return null;
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / values.length;
    const sorted = [...values].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const median = sorted[Math.floor(sorted.length / 2)];
    const stdDev = Math.sqrt(values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / values.length);
    return { mean: mean.toFixed(2), min, max, median, stdDev: stdDev.toFixed(2), count: values.length };
  };

  const getTopCategories = (column, limit = 5) => {
    const counts = {};
    data.forEach(row => { counts[row[column]] = (counts[row[column]] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, value]) => ({ name, value }));
  };

  const handleColumnEdit = (colName) => {
    setEditingColumn(colName);
    setEditValue(colName);
  };

  const saveColumnEdit = () => {
    if (editValue && editValue !== editingColumn && !columns.includes(editValue)) {
      const newColumns = columns.map(col => col === editingColumn ? editValue : col);
      const newData = data.map(row => {
        const newRow = { ...row };
        newRow[editValue] = newRow[editingColumn];
        delete newRow[editingColumn];
        return newRow;
      });
      setColumns(newColumns);
      setData(newData);
      if (selectedXAxis === editingColumn) setSelectedXAxis(editValue);
      if (selectedYAxis === editingColumn) setSelectedYAxis(editValue);
    }
    setEditingColumn(null);
  };

  const generateReport = () => {
    const numericCols = getNumericColumns();
    let report = `DATA VISUALIZATION REPORT\nGenerated: ${new Date().toLocaleString()}\nDataset: ${fileName}\nRecords: ${data.length} | Columns: ${columns.length}\n\n`;
    report += `DATASET COLUMNS: ${columns.join(', ')}\n\n`;

    if (selectedCharts.bar && numericCols.length > 0) {
      const stats = calculateStats(selectedYAxis);
      report += `BAR CHART - ${selectedYAxis}\nX-Axis: ${selectedXAxis} | Y-Axis: ${selectedYAxis}\n`;
      report += `Purpose: Compare values across categories\n`;
      if (stats) report += `Stats: Mean=${stats.mean}, Min=${stats.min}, Max=${stats.max}, Median=${stats.median}, StdDev=${stats.stdDev}\n`;
      report += `Insight: Tallest bars show peak values, shortest show minimums. Look for patterns and outliers.\n\n`;
    }

    if (selectedCharts.line && numericCols.length > 0) {
      report += `LINE CHART - Trend Analysis\n`;
      report += `Purpose: Track trends and patterns over sequence\n`;
      report += `Insight: Shows upward/downward trends, cycles, and anomalies. Steep slopes indicate rapid changes.\n\n`;
    }

    if (selectedCharts.area && numericCols.length > 0) {
      report += `AREA CHART - Cumulative Volume\n`;
      report += `Purpose: Emphasize magnitude and cumulative totals\n`;
      report += `Insight: Filled areas make volume more apparent. Use for composition over time.\n\n`;
    }

    if (selectedCharts.pie && getCategoricalColumns().length > 0) {
      const topCats = getTopCategories(getCategoricalColumns()[0]);
      report += `PIE CHART - ${getCategoricalColumns()[0]} Distribution\n`;
      report += `Top Categories:\n`;
      topCats.forEach((cat, idx) => {
        const percent = ((cat.value / data.length) * 100).toFixed(1);
        report += `  ${idx + 1}. ${cat.name}: ${cat.value} (${percent}%)\n`;
      });
      report += `Insight: Larger slices dominate. Works best with 5-7 categories.\n\n`;
    }

    if (selectedCharts.scatter && numericCols.length >= 2) {
      report += `SCATTER PLOT - Correlation Analysis\n`;
      report += `X-Axis: ${numericCols[0]} | Y-Axis: ${numericCols[1]}\n`;
      report += `Purpose: Identify relationships between variables\n`;
      report += `Insight: Upward trend=positive correlation, downward=negative, scattered=no correlation. Look for clusters.\n\n`;
    }

    report += `STATISTICAL SUMMARY\n`;
    numericCols.forEach(col => {
      const stats = calculateStats(col);
      if (stats) report += `${col}: Mean=${stats.mean}, Median=${stats.median}, Range=${stats.min}-${stats.max}, StdDev=${stats.stdDev}\n`;
    });

    report += `\nRECOMMENDATIONS:\n1. Review outliers in visualizations\n2. Investigate identified trends and patterns\n3. Analyze correlations between variables\n4. Consider data segmentation\n5. Plan forecasting based on patterns\n\nEnd of Report`;
    return report;
  };

  const downloadReport = (format) => {
    const reportText = generateReport();
    const blob = new Blob([reportText], { type: format === 'txt' ? 'text/plain' : 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visualization-report-${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const numericCols = getNumericColumns();
  const categoricalCols = getCategoricalColumns();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex">
      {data && (
        <div className={`${sidebarOpen ? 'w-80' : 'w-16'} bg-white shadow-xl transition-all duration-300 overflow-hidden border-r border-slate-200`}>
          <div className="p-4 border-b border-slate-200 flex justify-between items-center sticky top-0 bg-white">
            {sidebarOpen && <h2 className="text-lg font-bold text-slate-800">Controls</h2>}
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-slate-100 rounded">
              <ChevronRight className={`w-5 h-5 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {sidebarOpen && (
            <div className="p-4 overflow-y-auto h-[calc(100vh-70px)] pb-20">
              <div className="mb-6">
                <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Charts
                </h3>
                {CHART_TYPES.map(chart => (
                  <label key={chart.id} className="flex items-center gap-2 p-2 hover:bg-slate-100 rounded cursor-pointer">
                    <input type="checkbox" checked={selectedCharts[chart.id]} onChange={(e) => setSelectedCharts({...selectedCharts, [chart.id]: e.target.checked})} className="w-4 h-4" />
                    <span className="text-xl">{chart.icon}</span>
                    <span className="text-sm text-slate-700">{chart.name}</span>
                  </label>
                ))}
              </div>

              <div className="border-t border-slate-200 my-6"></div>

              <div className="mb-6">
                <h3 className="font-semibold text-slate-700 mb-3">Axes</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">X-Axis</label>
                    <select value={selectedXAxis} onChange={(e) => setSelectedXAxis(e.target.value)} className="w-full p-2 border border-slate-300 rounded text-sm">
                      {columns.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-600 block mb-1">Y-Axis</label>
                    <select value={selectedYAxis} onChange={(e) => setSelectedYAxis(e.target.value)} className="w-full p-2 border border-slate-300 rounded text-sm">
                      {numericCols.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 my-6"></div>

              <div className="mb-6">
                <h3 className="font-semibold text-slate-700 mb-3">Edit Columns</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {columns.map(col => (
                    <div key={col} className="flex items-center gap-2 p-2 bg-slate-50 rounded text-sm">
                      {editingColumn === col ? (
                        <>
                          <input type="text" value={editValue} onChange={(e) => setEditValue(e.target.value)} className="flex-1 px-2 py-1 text-sm border border-blue-300 rounded" autoFocus />
                          <button onClick={saveColumnEdit} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check className="w-4 h-4" /></button>
                          <button onClick={() => setEditingColumn(null)} className="p-1 text-red-600 hover:bg-red-50 rounded"><X className="w-4 h-4" /></button>
                        </>
                      ) : (
                        <>
                          <span className="flex-1 truncate text-slate-700">{col}</span>
                          <button onClick={() => handleColumnEdit(col)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-3 h-3" /></button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 my-6"></div>

              <div className="mb-6">
                <h3 className="font-semibold text-slate-700 mb-3">Download Report</h3>
                <div className="space-y-2">
                  <button onClick={() => downloadReport('txt')} className="w-full p-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm flex items-center justify-center gap-2">
                    <Download className="w-4 h-4" /> TXT
                  </button>
                  <button onClick={() => downloadReport('pdf')} className="w-full p-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm flex items-center justify-center gap-2">
                    <Download className="w-4 h-4" /> PDF
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-2">Advanced Data Visualization Dashboard</h1>
            <p className="text-slate-600">Upload CSV → Customize → Download Reports</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <label className="flex flex-col items-center justify-center border-3 border-dashed border-slate-300 rounded-lg p-12 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
              <Upload className="w-16 h-16 text-slate-400 mb-4" />
              <span className="text-lg font-semibold text-slate-700 mb-2">{fileName || 'Click to upload CSV file'}</span>
              <span className="text-sm text-slate-500">CSV files only</span>
              <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
            {error && <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>}
          </div>

          {data && data.length > 0 && (
            <div className="space-y-8">
              {selectedCharts.bar && numericCols.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-2xl font-bold text-slate-800 mb-4">📊 Bar Chart - {selectedYAxis}</h2>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={data.slice(0, 15)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey={selectedXAxis} angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey={selectedYAxis} fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h3 className="font-semibold text-slate-800 mb-2">📊 Detailed Analysis</h3>
                    {(() => {
                      const stats = calculateStats(selectedYAxis);
                      return (
                        <div>
                          <p className="text-slate-700 mb-3"><strong>Purpose:</strong> Compare values across categories and identify peak vs minimum values.</p>
                          {stats && (
                            <div className="bg-white p-3 rounded mb-3 text-sm">
                              <strong>Statistics for {selectedYAxis}:</strong>
                              <ul className="list-disc list-inside mt-2 space-y-1">
                                <li>Mean: {stats.mean}</li>
                                <li>Median: {stats.median}</li>
                                <li>Range: {stats.min} to {stats.max}</li>
                                <li>Std Dev: {stats.stdDev}</li>
                              </ul>
                            </div>
                          )}
                          <p className="text-slate-700 text-sm"><strong>Key Insights:</strong> Tallest bars show peaks, shortest show minimums. Large variations indicate high diversity. Even heights suggest uniform performance.</p>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {selectedCharts.line && numericCols.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-2xl font-bold text-slate-800 mb-4">📈 Line Chart - Trend Analysis</h2>
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={data.slice(0, 30)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey={selectedXAxis} angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey={selectedYAxis} stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                    <h3 className="font-semibold text-slate-800 mb-2">📈 Detailed Analysis</h3>
                    <p className="text-slate-700 mb-2"><strong>Purpose:</strong> Track trends, cycles, and patterns over sequence.</p>
                    <p className="text-slate-700 text-sm"><strong>Key Insights:</strong> Upward slopes show growth. Downward slopes show decline. Flat lines indicate stability. Sharp turns mark sudden changes. Look for seasonal patterns and anomalies.</p>
                  </div>
                </div>
              )}

              {selectedCharts.area && numericCols.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-2xl font-bold text-slate-800 mb-4">📉 Area Chart - Cumulative Volume</h2>
                  <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={data.slice(0, 30)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey={selectedXAxis} angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey={selectedYAxis} fill="#10b981" stroke="#059669" />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="mt-6 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                    <h3 className="font-semibold text-slate-800 mb-2">📉 Detailed Analysis</h3>
                    <p className="text-slate-700 mb-2"><strong>Purpose:</strong> Emphasize magnitude and cumulative totals over sequence.</p>
                    <p className="text-slate-700 text-sm"><strong>Key Insights:</strong> Filled area emphasizes volume. Taller filled area = higher magnitude. Use to show composition or cumulative contribution over time. More visually impactful than line charts.</p>
                  </div>
                </div>
              )}

              {selectedCharts.pie && categoricalCols.length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-2xl font-bold text-slate-800 mb-4">🥧 Pie Chart - {categoricalCols[0]} Distribution</h2>
                  <ResponsiveContainer width="100%" height={350}>
                    <PieChart>
                      <Pie data={getTopCategories(categoricalCols[0])} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: ${value}`} outerRadius={100} fill="#8884d8" dataKey="value">
                        {getTopCategories(categoricalCols[0]).map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <h3 className="font-semibold text-slate-800 mb-2">🥧 Detailed Analysis</h3>
                    <div className="text-sm mb-3">
                      <strong>Top Categories:</strong>
                      {getTopCategories(categoricalCols[0]).map((cat, idx) => (
                        <div key={idx} className="text-slate-700">
                          {idx + 1}. {cat.name}: {cat.value} ({((cat.value / data.length) * 100).toFixed(1)}%)
                        </div>
                      ))}
                    </div>
                    <p className="text-slate-700 text-sm"><strong>Key Insights:</strong> Larger slices dominate. Compare slice sizes to understand distribution. Works best with 5-7 categories. Helps identify major contributors vs niche segments.</p>
                  </div>
                </div>
              )}

              {selectedCharts.scatter && numericCols.length >= 2 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h2 className="text-2xl font-bold text-slate-800 mb-4">⚫ Scatter Plot - Correlation Analysis</h2>
                  <ResponsiveContainer width="100%" height={350}>
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey={numericCols[0]} name={numericCols[0]} />
                      <YAxis dataKey={numericCols[1]} name={numericCols[1]} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Legend />
                      <Scatter name="Data Points" data={data} fill="#8b5cf6" />
                    </ScatterChart>
                  </ResponsiveContainer>
                  <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <h3 className="font-semibold text-slate-800 mb-2">⚫ Detailed Analysis</h3>
                    <p className="text-slate-700 mb-2"><strong>Purpose:</strong> Reveal relationships and correlations between two variables.</p>
                    <p className="text-slate-700 text-sm"><strong>Key Insights:</strong> Upward trend = positive correlation (as X increases, Y increases). Downward trend = negative correlation (as X increases, Y decreases). Random scatter = no correlation. Clusters indicate subgroups. Outliers warrant investigation.</p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-slate-800 mb-4">📊 Dataset Summary</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Total Records</p>
                    <p className="text-2xl font-bold text-slate-800">{data.length}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Total Columns</p>
                    <p className="text-2xl font-bold text-slate-800">{columns.length}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Numeric Columns</p>
                    <p className="text-2xl font-bold text-slate-800">{numericCols.length}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!data && (
            <div className="text-center py-20">
              <p className="text-slate-500 text-lg">Upload a CSV file to start visualizing your data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
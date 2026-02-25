'use client';

import { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function Home() {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState('');
  const [tables, setTables] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [xColumn, setXColumn] = useState('');
  const [yColumns, setYColumns] = useState<string[]>([]);
  const [colors, setColors] = useState<{ [key: string]: string }>({});
  const [xMin, setXMin] = useState<number | undefined>(undefined);
  const [xMax, setXMax] = useState<number | undefined>(undefined);
  const [yMin, setYMin] = useState<number | undefined>(undefined);
  const [yMax, setYMax] = useState<number | undefined>(undefined);

  useEffect(() => {
    fetch('/api/db/list')
      .then(res => res.json())
      .then(data => setFiles(data.files ?? []));
  }, []);

  useEffect(() => {
    if (selectedFile) {
      fetch(`/api/db/tables/${selectedFile}`)
        .then(res => res.json())
        .then(data => setTables(data.tables));
    }
  }, [selectedFile]);

  useEffect(() => {
    if (selectedFile && selectedTable) {
      fetch(`/api/db/data/${selectedFile}/${selectedTable}`)
        .then(res => res.json())
        .then(({ data, columns }) => {
          const safeData = Array.isArray(data) ? data : [];
          const safeColumns = Array.isArray(columns) ? columns : [];

          setData(safeData);
          setColumns(safeColumns);
          setXColumn(safeColumns[0] || '');
          setYColumns(safeColumns.slice(1));
          const newColors: Record<string, string> = {};
          safeColumns.slice(1).forEach((col: string) => {
            newColors[col] = '#' + Math.floor(Math.random()*16777215).toString(16);
          });
          setColors(newColors);
        });
    }
  }, [selectedFile, selectedTable]);

  const safeRows = Array.isArray(data) ? data : [];

  const chartData = {
    labels: safeRows.map(row => row[xColumn]),
    datasets: yColumns.map(yCol => ({
      label: yCol,
      data: safeRows.map(row => row[yCol]),
      borderColor: colors[yCol],
      backgroundColor: colors[yCol] + '50', // semi-transparent
      fill: false,
    })),
  };

  const options = {
    responsive: true,
    scales: {
      x: {
        min: xMin,
        max: xMax,
      },
      y: {
        min: yMin,
        max: yMax,
      },
    },
  };

  const handleYColumnChange = (col: string, checked: boolean) => {
    if (checked) {
      setYColumns([...yColumns, col]);
      if (!colors[col]) {
        colors[col] = '#' + Math.floor(Math.random()*16777215).toString(16);
        setColors({...colors});
      }
    } else {
      setYColumns(yColumns.filter(c => c !== col));
    }
  };

  const handleColorChange = (col: string, color: string) => {
    setColors({ ...colors, [col]: color });
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">SQLite Data Viewer</h1>
      
      <div className="mb-4">
        <label className="block mb-2">Select DB File:</label>
        <select value={selectedFile} onChange={e => setSelectedFile(e.target.value)} className="border p-2 w-full">
          <option value="">-- Select --</option>
          {files.map(file => <option key={file} value={file}>{file}</option>)}
        </select>
      </div>
      
      {selectedFile && (
        <div className="mb-4">
          <label className="block mb-2">Select Table:</label>
          <select value={selectedTable} onChange={e => setSelectedTable(e.target.value)} className="border p-2 w-full">
            <option value="">-- Select --</option>
            {tables.map(table => <option key={table} value={table}>{table}</option>)}
          </select>
        </div>
      )}
      
      {selectedTable && (
        <>
          <div className="mb-4">
            <label className="block mb-2">X-Axis Column:</label>
            <select value={xColumn} onChange={e => setXColumn(e.target.value)} className="border p-2 w-full">
              {columns.map(col => <option key={col} value={col}>{col}</option>)}
            </select>
          </div>
          
          <div className="mb-4">
            <label className="block mb-2">Y-Axis Columns:</label>
            {columns.filter(col => col !== xColumn).map(col => (
              <div key={col} className="flex items-center mb-2">
                <input
                  type="checkbox"
                  checked={yColumns.includes(col)}
                  onChange={e => handleYColumnChange(col, e.target.checked)}
                  className="mr-2"
                />
                <span className="mr-2">{col}</span>
                <input
                  type="color"
                  value={colors[col] || '#000000'}
                  onChange={e => handleColorChange(col, e.target.value)}
                  className="ml-auto"
                />
              </div>
            ))}
          </div>
          
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-2">X Min:</label>
              <input type="number" value={xMin ?? ''} onChange={e => setXMin(e.target.value ? Number(e.target.value) : undefined)} className="border p-2 w-full" />
            </div>
            <div>
              <label className="block mb-2">X Max:</label>
              <input type="number" value={xMax ?? ''} onChange={e => setXMax(e.target.value ? Number(e.target.value) : undefined)} className="border p-2 w-full" />
            </div>
            <div>
              <label className="block mb-2">Y Min:</label>
              <input type="number" value={yMin ?? ''} onChange={e => setYMin(e.target.value ? Number(e.target.value) : undefined)} className="border p-2 w-full" />
            </div>
            <div>
              <label className="block mb-2">Y Max:</label>
              <input type="number" value={yMax ?? ''} onChange={e => setYMax(e.target.value ? Number(e.target.value) : undefined)} className="border p-2 w-full" />
            </div>
          </div>
          
          <div>
            <Line data={chartData} options={options} />
          </div>
        </>
      )}
    </div>
  );
}
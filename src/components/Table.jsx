import React from 'react';
import { twMerge } from 'tailwind-merge';

const Table = ({ headers, data, renderRow, className }) => {
  return (
    <div className={twMerge("w-full overflow-x-auto rounded-xl border border-slate-100", className)}>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-bottom border-slate-100">
            {headers.map((header, idx) => (
              <th key={idx} className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((item, idx) => renderRow(item, idx))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;

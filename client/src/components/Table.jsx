export default function Table({ cols, rows, sel, onRow, keyOf, rowClass }) {
  return (
    <div className="tw"><table>
      <thead><tr>{cols.map((c) => <th key={c[0]}>{c[0]}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => {
          const k = keyOf(r);
          return (
            <tr key={k} className={(sel === k ? 'sel ' : '') + (rowClass ? rowClass(r) : '')} onClick={() => onRow && onRow(k)}>
              {cols.map((c) => <td key={c[0]}>{c[1](r)}</td>)}
            </tr>
          );
        })}
        {!rows.length && <tr><td colSpan={cols.length}>No records.</td></tr>}
      </tbody>
    </table></div>
  );
}
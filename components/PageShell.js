// Khung chung cho mỗi trang: dải màu đầu trang + các khối chức năng (sẽ thay dần bằng chức năng thật)
export default function PageShell({ title, desc, color, blocks, children }) {
  return (
    <>
      <div className="hero" style={{ background: color }}><h1>{title}</h1><p>{desc}</p></div>
      {children}
      <div className="grid">
        {blocks.map(b => (
          <div className="box" key={b.t}>
            <h3>{b.t}</h3>
            <ul>{b.items.map(i => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </div>
    </>
  );
}

import { useReveal } from "../hook/useReveal.js";

const Reveal = ({ children, delay = 0, className = "", as: Tag = "div" }) => {
  const [ref, shown] = useReveal();
  return (
    <Tag ref={ref} className={`reveal ${shown ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` }}>
      {children}
    </Tag>
  );
};

export default Reveal;
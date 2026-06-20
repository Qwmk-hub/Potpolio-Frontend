import type { ListItem } from "../../data/home";

interface CardListProps {
  items: ListItem[];
}

export default function CardList({ items }: CardListProps) {
  return (
    <ul className="card__list">
      {items.map((item, index) => (
        <li className="card__item" key={`${item.title}-${index}`}>
          <span className="card__bullet">-</span>
          <span className="card__title">
            {item.title}
            {item.hasAttachment && (
              <span className="card__attachment" aria-label="첨부파일">
                📎
              </span>
            )}
          </span>
          <span className="card__date">{item.date}</span>
        </li>
      ))}
    </ul>
  );
}

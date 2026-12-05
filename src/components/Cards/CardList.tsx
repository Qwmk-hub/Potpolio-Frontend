import type { Post } from "../../content/types";
export default function CardList({ items }: { items: Post[] }) {
  if (!items.length) return <p className="card__empty">등록된 소식이 없습니다.</p>;
  return <ul className="card__list">{items.map(item => <li className="card__item" key={item.id}>
    <span className="card__bullet">-</span><a className="card__title" href={`#post/${item.id}`} title={item.title}>{item.title}</a>
    <span className="card__date">{item.sortDate.slice(0,7).replace("-", ".")}</span>
  </li>)}</ul>;
}

import { ConsoleIcon } from "../ConsoleIcon";
import { RailOrder } from "../rail-order";
import { sectionNames, type Section } from "../sections";

/** What the order list shows and reports. */
export interface MenuOrderProps {
  /** The sections in the order the menu shows them now. */
  order: readonly Section[];
  /** Called with the new order after a move or a reset. */
  onChange(order: Section[]): void;
}

/**
 * The order of the sections in the menu, set in Settings. Each section has
 * Up and Down buttons, not a drag handle, so the order can be changed by
 * touch, mouse or keyboard alike. A button that cannot move its section
 * further stays focusable and does nothing, so focus is not lost at the
 * top or the bottom of the list. Reset puts back the menu's own order.
 */
export function MenuOrder({ order, onChange }: MenuOrderProps) {
  const move = (section: Section, by: -1 | 1) => {
    const next = RailOrder.move(order, section, by);
    if (next.some((s, i) => s !== order[i])) onChange(next);
  };
  return (
    <div className="console-menu-order">
      <ol className="console-menu-order-list" aria-label="Menu order">
        {order.map((section, i) => (
          <li key={section} className="console-menu-order-row">
            <ConsoleIcon name={section} />
            <span className="console-menu-order-name">
              {sectionNames[section]}
            </span>
            <button
              type="button"
              className="console-secondary"
              aria-label={`Move ${sectionNames[section]} up`}
              aria-disabled={i === 0 || undefined}
              onClick={() => move(section, -1)}
            >
              Up
            </button>
            <button
              type="button"
              className="console-secondary"
              aria-label={`Move ${sectionNames[section]} down`}
              aria-disabled={i === order.length - 1 || undefined}
              onClick={() => move(section, 1)}
            >
              Down
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="console-secondary console-menu-order-reset"
        aria-disabled={RailOrder.isDefault(order) || undefined}
        onClick={() =>
          RailOrder.isDefault(order)
            ? undefined
            : onChange(RailOrder.settle(null))
        }
      >
        Reset order
      </button>
    </div>
  );
}

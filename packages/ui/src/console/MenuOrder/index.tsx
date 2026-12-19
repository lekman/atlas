// biome-ignore-all lint/a11y/useAriaPropsForRole: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { ConsoleIcon } from "../ConsoleIcon";
import { RailHidden } from "../rail-hidden";
import { RailOrder } from "../rail-order";
import { sectionNames, type Section } from "../sections";

/** What the order list shows and reports. */
export interface MenuOrderProps {
  /** The sections in the order the menu shows them now. */
  order: readonly Section[];
  /** Called with the new order after a move or a reset. */
  onChange(order: Section[]): void;
  /** The sections hidden from the menu. Leave out, with its callback, to show no switches. */
  hidden?: readonly Section[];
  /** Called with the hidden sections after one is shown or hidden. */
  onHidden?(hidden: Section[]): void;
}

/**
 * The order of the sections in the menu, set in Settings. Each section has
 * Up and Down buttons, not a drag handle, so the order can be changed by
 * touch, mouse or keyboard alike. A button that cannot move its section
 * further stays focusable and does nothing, so focus is not lost at the
 * top or the bottom of the list. Reset puts back the menu's own order.
 * Each section's Show switch takes it out of the menu or puts it back;
 * the last section shown cannot be hidden, so the menu is never empty.
 */
export function MenuOrder({
  order,
  onChange,
  hidden,
  onHidden,
}: MenuOrderProps) {
  const shown = hidden ? RailHidden.visible(order, hidden).length : 0;
  const move = (section: Section, by: -1 | 1) => {
    const next = RailOrder.move(order, section, by);
    if (next.some((s, i) => s !== order[i])) onChange(next);
  };
  return (
    <div className="console-menu-order">
      <ol className="console-menu-order-list" aria-label="Menu order">
        {order.map((section, i) => (
          <li
            key={section}
            className="console-menu-order-row"
            data-hidden={hidden?.includes(section) || undefined}
          >
            <ConsoleIcon name={section} />
            <span className="console-menu-order-name">
              {sectionNames[section]}
            </span>
            {hidden && onHidden ? (
              <input
                type="checkbox"
                role="switch"
                className="console-toggle"
                aria-label={`Show ${sectionNames[section]}`}
                checked={!hidden.includes(section)}
                disabled={!hidden.includes(section) && shown === 1}
                onChange={(e) =>
                  onHidden(RailHidden.set(hidden, section, e.target.checked))
                }
              />
            ) : null}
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
      {hidden?.length ? (
        <p className="console-menu-order-note">
          A hidden section shows no count in the menu, such as the asks waiting
          in Beam.
        </p>
      ) : null}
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

import { Drawer } from "vaul";
import { X } from "lucide-react";

export function IOSBottomSheet({
  open,
  onOpenChange,
  title,
  eyebrow,
  description,
  children,
  maxWidth = "560px",
  showCloseButton = true,
}) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
      noBodyStyles
    >
      <Drawer.Portal>
        <Drawer.Overlay className="ios-sheet-overlay" />
        <Drawer.Content
          className="ios-sheet-content"
          style={{ "--sheet-max-width": maxWidth }}
        >
          <div className="ios-sheet-handle-wrap">
            <Drawer.Handle className="ios-sheet-handle" />
          </div>

          <div className="ios-sheet-header">
            <div>
              {eyebrow && <p className="eyebrow ios-sheet-eyebrow">{eyebrow}</p>}
              <Drawer.Title className="ios-sheet-title">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="ios-sheet-description">
                  {description}
                </Drawer.Description>
              ) : (
                <Drawer.Description className="visually-hidden">
                  {title}
                </Drawer.Description>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                className="icon-button ios-sheet-close"
                aria-label={`Close ${title}`}
                onClick={() => onOpenChange(false)}
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="ios-sheet-body">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

import { useState } from "react";
import { Button, Modal } from "@tmog/react";
import { Icon } from "@tmog/icons";
import { TreeIcon } from "@k511/ds";
import { useTranslation } from "react-i18next";
import type { HelpTopicId } from "./helpMessages";
import "./panelHelp.css";

type Page = { title: string; body: string[]; assetTypes?: boolean };
const ASSET_TYPES = [
  ["mesh", "box"],
  ["assembly", "boxes"],
  ["rigid", "bone"],
  ["skinned", "bone-skin"],
] as const;

/**
 * The ⓘ button of a panel header. It opens the panel's help as a modal over
 * the whole app, in pages; only Close (or Escape) gets back to the editor.
 */
export function PanelHelp({ topic }: { topic: HelpTopicId }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const panel = t(`help.topics.${topic}.title`);
  const pages = t(`help.topics.${topic}.pages`, {
    returnObjects: true,
  }) as Page[];
  const page = pages[Math.min(index, pages.length - 1)]!;
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className="panel-help-button"
        aria-label={t("help.open", { panel })}
        title={t("help.open", { panel })}
        data-help={topic}
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
      >
        <Icon name="info" className="icon icon-16" />
      </button>
      <Modal
        opened={open}
        onClose={close}
        icon="info"
        title={t("help.dialog", { panel })}
        closeOnClickOutside={false}
        closeButtonProps={{ "aria-label": t("help.close") }}
        headerDivider
        actions={
          <div className="panel-help-actions">
            <span className="muted" aria-live="polite">
              {t("help.page", { page: index + 1, count: pages.length })}
            </span>
            <Button
              size="xs"
              variant="ghost"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
            >
              {t("help.previous")}
            </Button>
            <Button
              size="xs"
              variant="ghost"
              disabled={index >= pages.length - 1}
              onClick={() => setIndex((i) => i + 1)}
            >
              {t("help.next")}
            </Button>
            <Button size="xs" onClick={close}>
              {t("help.close")}
            </Button>
          </div>
        }
      >
        <section className="panel-help-page" data-help-page={index}>
          <h3>{page.title}</h3>
          {page.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {page.assetTypes && (
            <ul className="panel-help-types">
              {ASSET_TYPES.map(([type, icon]) => (
                <li key={type}>
                  <TreeIcon name={icon} className="icon icon-18" />
                  <div>
                    <strong>{t(`help.types.${type}.name`)}</strong>
                    <p>{t(`help.types.${type}.text`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Modal>
    </>
  );
}

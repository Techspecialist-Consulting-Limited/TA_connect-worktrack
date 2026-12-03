"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Modal, type ModalProps } from "./Modal";

/**
 * A centred card whose being open is kept in the address, so reload and Back work and each card
 * lies over the one before it. Closing removes only the entries that opened it.
 */
export function Layer({ close, closeAll, back, ...card }: Omit<ModalProps, "onClose" | "back"> & {
  close: string[];
  /** Every entry of the stack this card lies on: the close button leaves all of them. */
  closeAll?: string[];
  /** The name of the card beneath, when there is one: Back returns to it. */
  back?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const leave = (keys: string[]) => {
    const next = new URLSearchParams(params.toString());
    for (const key of keys) next.delete(key);
    const text = next.toString();
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };
  return (
    <Modal
      {...card}
      back={back ? { label: back, onClick: () => leave(close) } : undefined}
      // Escape steps back one card; the close button leaves the whole stack.
      onClose={() => leave(close)}
      onCloseAll={back && closeAll ? () => leave([...close, ...closeAll]) : undefined}
    />
  );
}

/** Moves within an open card, such as to another month, by changing one entry of the address. */
export function useAddress() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
}

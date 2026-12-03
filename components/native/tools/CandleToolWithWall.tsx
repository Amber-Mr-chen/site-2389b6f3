"use client";

import { useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { CandleLighter } from "./CandleLighter";
import { CandleWall, type Candle } from "./CandleWall";

type S = ReturnType<typeof uiStringsFor>;

type Props = { strings: S; wallLimit?: number };

/**
 * The candle page's first screen: the lighter and the wall below it as one
 * loop. A candle a visitor just lights is prepended to the wall at once
 * (CandleWall dedupes by id, so the next fetch cannot show it twice).
 */
export function CandleToolWithWall({ strings, wallLimit = 12 }: Props) {
  const [fresh, setFresh] = useState<Candle[]>([]);
  return (
    <>
      <CandleLighter
        strings={strings}
        onLit={(candle) =>
          setFresh((prev) => [candle, ...prev].slice(0, wallLimit))
        }
      />
      <div className="tool-under">
        <CandleWall
          heading={strings.cwLabel}
          countTemplate={strings.cwCount}
          emptyLine={strings.cwEmpty}
          errorLine={strings.cwError}
          limit={wallLimit}
          newCandles={fresh}
        />
      </div>
    </>
  );
}

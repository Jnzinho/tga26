import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function toPath(rows: string[]) {
  return rows
    .flatMap((row, y) => [...row].map((cell, x) => (cell === "#" ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
}

function pixelIcon(rows: string[]) {
  const width = rows[0].length;
  const height = rows.length;
  const d = toPath(rows);
  return function PixelIcon({ className = "", ...props }: IconProps) {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        height="1em"
        width={`${width / height}em`}
        fill="currentColor"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        {...props}
      >
        <path d={d} />
      </svg>
    );
  };
}

export const TrophyIcon = pixelIcon([
  "#########",
  "#.#####.#",
  "#.#####.#",
  ".#######.",
  "..#####..",
  "...###...",
  "....#....",
  "...###...",
  "..#####..",
]);

export const HeartIcon = pixelIcon([
  ".##...##.",
  "####.####",
  "#########",
  "#########",
  ".#######.",
  "..#####..",
  "...###...",
  "....#....",
]);

export const ChevronRightIcon = pixelIcon(["#....", "##...", "###..", "####.", "#####", "####.", "###..", "##...", "#...."]);

export const ChevronLeftIcon = pixelIcon(["....#", "...##", "..###", ".####", "#####", ".####", "..###", "...##", "....#"]);

export const SkipIcon = pixelIcon([
  "#.....#",
  "##....#",
  "###...#",
  "####..#",
  "#####.#",
  "####..#",
  "###...#",
  "##....#",
  "#.....#",
]);

export const CheckIcon = pixelIcon([
  "........#",
  ".......##",
  "#.....##.",
  "##...##..",
  ".##.##...",
  "..###....",
  "...#.....",
]);

export const SpotIcon = pixelIcon([
  "..####..",
  ".######.",
  "########",
  "#######.",
  ".######.",
  "..#####.",
  "...##...",
]);

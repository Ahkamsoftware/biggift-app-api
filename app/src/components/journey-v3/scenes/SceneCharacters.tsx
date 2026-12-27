import { type SceneCharacter } from "../sceneData";
import { Raj } from "../characters/Raj";
import { Dinesh } from "../characters/Dinesh";
import { BankManager, Father, TeamMember } from "../characters/Supporting";

interface Props {
  characters: SceneCharacter[];
  active: boolean;
}

function CharacterSvg({ char }: { char: SceneCharacter }) {
  const common = {
    pose: char.pose ?? "stand",
    animate: char.animate ?? false,
    expression: char.expression ?? "neutral",
    flip: char.flip ?? false,
    outfit: char.outfit ?? "casual",
    x: 50,
    y: 20,
    scale: char.scale ?? 1,
  };

  let el: React.ReactNode = null;
  switch (char.who) {
    case "raj":
      el = <Raj {...common} />;
      break;
    case "dinesh":
      el = <Dinesh {...common} />;
      break;
    case "bankManager":
      el = <BankManager {...common} />;
      break;
    case "father":
      el = <Father {...common} />;
      break;
    case "teamMember":
      el = <TeamMember {...common} variant={char.variant ?? 0} />;
      break;
  }

  if (!el) return null;

  return (
    <svg
      viewBox="0 0 120 220"
      width={120 * (char.scale ?? 1)}
      height={220 * (char.scale ?? 1)}
      style={{ overflow: "visible" }}
    >
      {el}
    </svg>
  );
}

export function SceneCharacters({ characters, active }: Props) {
  if (!characters.length) return null;

  return (
    <div
      className="flex items-end gap-2"
      style={{
        transform: active ? "translateY(0)" : "translateY(30px)",
        opacity: active ? 1 : 0,
        transition: "all 0.8s cubic-bezier(.4,0,.2,1)",
      }}
    >
      {characters.map((char, i) => (
        <CharacterSvg key={i} char={char} />
      ))}
    </div>
  );
}

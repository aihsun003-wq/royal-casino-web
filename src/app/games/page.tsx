import { Lobby } from "@/components/lobby";
export default function Games() {
  return (<>
    <h1>🎰 לובי המשחקים</h1>
    <p className="muted">בחר משחק — כל משחק נפתח במסך מלא משלו. כל התוצאות מחושבות בשרת עם RNG מאובטח,
      וכל הימור ותשלום מתועדים בארנק שלך.</p>
    <Lobby />
  </>);
}

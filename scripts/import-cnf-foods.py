"""Build the Add meal catalog from Health Canada's 2026 CNF ZIP."""
import csv
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

# Keep familiar labels from the prototype while retaining the official names for search.
DISPLAY_NAMES = {
    4523: "Cooked white rice", 842: "Roasted chicken breast", 1704: "Banana",
    4497: "Cooked brown rice", 1414: "Plain oatmeal, prepared", 1696: "Apple with skin",
    2363: "Raw cucumber", 2375: "Boiled broccoli", 3390: "Boiled chickpeas",
    3393: "Boiled lentils", 3404: "Firm or extra-firm tofu", 4067: "Whole wheat bread",
    4490: "Cooked couscous", 4517: "Cooked whole wheat pasta", 130: "Hard-boiled egg",
    6979: "Plain fat-free Greek yogurt", 5867: "Spaghetti with meatballs in tomato sauce, canned",
    7422: "Spaghetti and meatballs, restaurant prepared", 6730: "Homemade lentil soup",
}
NUTRIENTS = ("208", "203", "205", "204", "291")  # kcal, protein, carbs, fat, fibre


def build_catalog(archive):
    def rows(filename):
        with archive.open(filename) as stream:
            yield from csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))

    amounts = {}
    for row in rows("Nutrient_Amount.csv"):
        nutrient = row["Nutrient_Code"]
        if nutrient in NUTRIENTS and row["Nutrient_Amount"]:
            amounts.setdefault(int(row["Food_Code"]), {})[nutrient] = float(row["Nutrient_Amount"])

    cup_weights = {
        int(row["Food_Code"]): float(row["Measure_Weight_Conversion"])
        for row in rows("Measure_Weight_Conversion.csv")
        if row["Measure_Code"] == "415" and float(row["Measure_Weight_Conversion"]) > 0
    }
    for row in rows("Food_Name.csv"):
        code = int(row["Food_Code"])
        official = row["Food_Description_EN"].strip()
        name = DISPLAY_NAMES.get(code, official)
        aliases = [row["Alternate_Description_EN"].strip(), official if name != official else ""]
        values = amounts[code]
        yield [code, name, ", ".join(filter(None, aliases)),
               *(values[key] for key in NUTRIENTS[:4]), values.get(NUTRIENTS[4]), cup_weights.get(code)]


if __name__ == "__main__":
    destination = Path(__file__).resolve().parents[1] / "public" / "cnf-foods-2026.json"
    with ZipFile(sys.argv[1]) as archive:
        catalog = sorted(build_catalog(archive))
    lines = (json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in catalog)
    destination.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")
    print(f"Wrote {len(catalog):,} foods to {destination.name}.")

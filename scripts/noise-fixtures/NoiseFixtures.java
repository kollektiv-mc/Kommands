import com.sk89q.worldedit.internal.expression.EvaluationException;
import com.sk89q.worldedit.internal.expression.Expression;
import java.util.ArrayList;
import java.util.List;

/**
 * Writes src/worldedit/expression/noise.fixtures.json: what WorldEdit's own expression
 * engine returns for its three noise functions. Upstream has no tests for them.
 *
 * Put these in one folder, then run the command below with Java 21 from the repo root.
 *
 *   https://maven.enginehub.org/repo/com/sk89q/worldedit/worldedit-core/7.3.8/worldedit-core-7.3.8.jar
 *     sha256 6f44db4b12c240de5f735c983ec6325ec7e544f5d18bebe6b4597cc92e25ed15
 *   https://maven.enginehub.org/repo/com/sk89q/lib/jlibnoise/1.0.0/jlibnoise-1.0.0.jar
 *     sha256 f41ced64981e822de5c295af03de75221a5d403adc685be1f55c3ef24b7d68f1
 *   from Maven Central: org.antlr:antlr4-runtime:4.13.1, com.google.guava:guava:32.1.3-jre,
 *     it.unimi.dsi:fastutil:8.5.12, org.apache.logging.log4j:log4j-api:2.19.0
 *
 *   java -cp "<folder>/*" scripts/noise-fixtures/NoiseFixtures.java \
 *     > src/worldedit/expression/noise.fixtures.json
 */
public class NoiseFixtures {
    private static final double[][] POINTS = {
        {0, 0, 0},
        {1, 1, 1},
        {-1, 1, -1},
        {0.3, -0.7, 0.45},
        {-0.123, -0.456, -0.789},
        {0.5, 0.25, -0.75},
        {12.7, -33.1, 8.9},
        {-1234.5, 678.25, 0.001},
    };

    private static final String[] SOURCES = {
        "perlin(0, x, y, z, 1, 6, 0.5)",
        "perlin(1, x, y, z, 1, 1, 0.5)",
        "perlin(-7, x, y, z, 2.5, 4, 0.3)",
        "perlin(42.9, x, y, z, 0.1, 3.9, 1.5)",
        "perlin(2147483647, x, y, z, 1, 4, 0.5)",
        "perlin(3000000000, x, y, z, 1, 4, 0.5)",
        "perlin(-3000000000, x, y, z, 1, 4, 0.5)",
        "perlin(0/0, x, y, z, 1, 4, 0.5)",
        "perlin(5, x, y, z, 1, 30, 0.9)",
        "perlin(5, x, y, z, 1500000000.7, 2, 0.5)",
        "perlin(5, x, y, z, 1, 0.9, 0.5)",
        "perlin(5, x, y, z, 1, 31, 0.5)",
        "ridgedmulti(0, x, y, z, 1, 6)",
        "ridgedmulti(1, x, y, z, 1, 1)",
        "ridgedmulti(-7, x, y, z, 2.5, 4)",
        "ridgedmulti(3000000000, x, y, z, 0.3, 4.7)",
        "ridgedmulti(5, x, y, z, 1, 30)",
        "ridgedmulti(5, x, y, z, 1, 99)",
        "ridgedmulti(5, x, y, z, 1, 0)",
        "ridgedmulti(5, x, y, z, 1500000000.7, 2)",
        "voronoi(0, x, y, z, 1)",
        "voronoi(-7, x, y, z, 2.5)",
        "voronoi(2147483647, x, y, z, 3)",
        "voronoi(3000000000, x, y, z, 0.4)",
        "voronoi(5, x, y, z, 100000.3)",
        "voronoi(5, x, y, z, 5000000000)",
    };

    public static void main(String[] args) throws Exception {
        List<String> points = new ArrayList<>();
        for (double[] p : POINTS) {
            points.add("    [" + p[0] + ", " + p[1] + ", " + p[2] + "]");
        }
        List<String> cases = new ArrayList<>();
        for (String source : SOURCES) {
            Expression expression = Expression.compile(source, "x", "y", "z");
            List<String> values = new ArrayList<>();
            for (double[] p : POINTS) {
                values.add(evaluate(expression, p));
            }
            cases.add("    { \"source\": \"" + source + "\", \"values\": ["
                + String.join(", ", values) + "] }");
        }
        System.out.println("{\n  \"points\": [\n" + String.join(",\n", points)
            + "\n  ],\n  \"cases\": [\n" + String.join(",\n", cases) + "\n  ]\n}");
    }

    /** `null` where WorldEdit refuses to evaluate, which is how a bad octave count shows. */
    private static String evaluate(Expression expression, double[] point) throws Exception {
        try {
            return Double.toString(expression.evaluate(point, -1));
        } catch (EvaluationException e) {
            return "null";
        }
    }
}

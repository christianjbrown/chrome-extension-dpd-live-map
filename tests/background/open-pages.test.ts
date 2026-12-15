import { OpenPages } from "../../src/background/open-pages";

describe("OpenPages", () => {
  it("gives the address of the extension's page in a tab", async () => {
    const getContexts = vi.fn().mockResolvedValue([{ documentUrl: "a.html" }]);

    expect(await new OpenPages({ getContexts }).addressIn(3)).toBe("a.html");
    expect(getContexts).toHaveBeenCalledWith({
      contextTypes: ["TAB"],
      tabIds: [3],
    });
  });

  it("gives nothing for a tab showing something else", async () => {
    const getContexts = vi.fn().mockResolvedValue([]);

    expect(await new OpenPages({ getContexts }).addressIn(3)).toBeUndefined();
  });
});

"""Server MCP per l'API OMDb (dati film/serie basati su IMDb).

Richiede la variabile d'ambiente OMDB_API_KEY (chiave gratuita su https://www.omdbapi.com/apikey.aspx).
"""

import os
from typing import Literal

import httpx
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

OMDB_URL = "https://www.omdbapi.com/"

mcp = MCPServer("omdb")


async def _omdb(params: dict) -> dict:
    key = os.environ.get("OMDB_API_KEY")
    if not key:
        raise ToolError("Variabile OMDB_API_KEY non impostata.")
    query = {k: v for k, v in params.items() if v not in (None, "")}
    query["apikey"] = key
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(OMDB_URL, params=query)
        data = resp.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise ToolError(f"OMDb non raggiungibile: {exc}") from exc
    if data.get("Response") == "False":
        raise ToolError(data.get("Error", "Errore OMDb sconosciuto"))
    return data


@mcp.tool()
async def search_titles(
    query: str,
    type: Literal["movie", "series", "episode"] | None = None,
    year: int | None = None,
    page: int = 1,
) -> dict:
    """Cerca film, serie o episodi per titolo. Restituisce fino a 10 risultati per pagina con ID IMDb."""
    data = await _omdb({"s": query, "type": type, "y": year, "page": page})
    return {"total": int(data.get("totalResults", 0)), "page": page, "results": data.get("Search", [])}


@mcp.tool()
async def get_title(
    imdb_id: str | None = None,
    title: str | None = None,
    year: int | None = None,
    full_plot: bool = False,
) -> dict:
    """Dettagli di un titolo (trama, cast, regia, voti IMDb/Rotten Tomatoes/Metacritic).
    Indica imdb_id (es. 'tt0111161') oppure title."""
    if not imdb_id and not title:
        raise ToolError("Serve imdb_id oppure title.")
    return await _omdb({"i": imdb_id, "t": title, "y": year, "plot": "full" if full_plot else "short"})


@mcp.tool()
async def get_episodes(imdb_id: str, season: int) -> dict:
    """Elenco episodi di una stagione di una serie (imdb_id della serie)."""
    return await _omdb({"i": imdb_id, "Season": season})


if __name__ == "__main__":
    mcp.run()

import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Box, TextField, InputAdornment, IconButton } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";

const SearchBar = ({
  endpoint,
  setData,
  filterKeys = [],
  fileterKeys = [], // legacy typo fallback
  placeholder = "Search...",
  refreshKey,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [localData, setLocalData] = useState([]);

  const activeKeys = filterKeys.length > 0 ? filterKeys : fileterKeys;

  useEffect(() => {
    let isCancelled = false;
    const fetchData = async () => {
      try {
        const response = await axios.get(endpoint, { withCredentials: true });
        const fetchedData =
          response.data.data || response.data.recordsets?.[0] || response.data || [];
        if (!isCancelled) {
          const list = Array.isArray(fetchedData) ? fetchedData : [];
          setLocalData(list);
          setData(list);
        }
      } catch (error) {
        console.error("Error fetching search data:", error);
      }
    };

    if (endpoint) {
      fetchData();
    }
    return () => {
      isCancelled = true;
    };
  }, [endpoint, refreshKey, setData]);

  const handleSearch = useCallback((e) => {
    setSearchTerm(e.target.value);
  }, []);

  const handleClear = () => {
    setSearchTerm("");
  };

  useEffect(() => {
    if (!activeKeys || activeKeys.length === 0) {
      return;
    }
    if (searchTerm.trim() === "") {
      setData(localData);
    } else {
      const term = searchTerm.toLowerCase();
      const filteredData = localData.filter((item) => {
        return activeKeys.some((key) => {
          const value = item[key];
          return value && String(value).toLowerCase().includes(term);
        });
      });
      setData(filteredData);
    }
  }, [searchTerm, localData, setData, activeKeys]);

  return (
    <Box sx={{ maxWidth: 500, mx: "auto", mb: 3 }}>
      <TextField
        fullWidth
        size="small"
        placeholder={placeholder}
        value={searchTerm}
        onChange={handleSearch}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: "#94a3b8" }} fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: searchTerm ? (
            <InputAdornment position="end">
              <IconButton size="small" onClick={handleClear} edge="end">
                <ClearIcon fontSize="small" sx={{ color: "#94a3b8" }} />
              </IconButton>
            </InputAdornment>
          ) : null,
          sx: {
            backgroundColor: "#ffffff",
            borderRadius: "24px",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.02)",
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: "#e2e8f0",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: "#cbd5e1",
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: "#2563eb",
            },
          },
        }}
      />
    </Box>
  );
};

export default SearchBar;

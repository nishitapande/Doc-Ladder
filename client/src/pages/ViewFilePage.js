import React, { useState, useContext, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Container, Box, Typography, Grid } from "@mui/material";
import FolderSharedIcon from "@mui/icons-material/FolderShared";

import SearchBar from "../components/SearchBar";
import AuthContext from "../Context";
import { baseURL } from "../baseURL";
import CardComp from "../components/CardComp";

const ViewFilePage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();
  const [data, setData] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* PAGE HEADER */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em", mb: 0.5 }}>
          Department Hub
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Access organizational archives and document ladders grouped by department.
        </Typography>
      </Box>

      {/* SEARCH BAR */}
      <SearchBar
        setData={setData}
        endpoint={`${baseURL}/security/userdepartments`}
        fileterKeys={["DEPARTMENT_NAME", "name"]}
        placeholder="Filter departments..."
      />

      {/* DEPARTMENT CARDS GRID */}
      {data.length === 0 ? (
        <Box
          sx={{
            py: 8,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <FolderSharedIcon sx={{ fontSize: 48, color: "#cbd5e1" }} />
          <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
            No departments available
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {data.map((department) => {
            const deptId = department.DEPARTMENT_ID || department.id;
            const deptName = department.DEPARTMENT_NAME || department.name;

            return (
              <Grid item xs={12} sm={6} md={4} key={deptId}>
                <Link to={`/documentList/${deptId}`} style={{ textDecoration: "none" }}>
                  <CardComp>{deptName}</CardComp>
                </Link>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Container>
  );
};

export default ViewFilePage;

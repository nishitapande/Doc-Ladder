import React, { useContext, useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist/build/pdf";
import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert,
  Chip,
  Stack,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ViewSidebarIcon from "@mui/icons-material/ViewSidebar";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import FitScreenIcon from "@mui/icons-material/FitScreen";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import DownloadIcon from "@mui/icons-material/Download";
import StickyNote2Icon from "@mui/icons-material/StickyNote2";
import ForumIcon from "@mui/icons-material/Forum";
import CloseIcon from "@mui/icons-material/Close";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import PdfThumbnail from "./studio/PdfThumbnail";
import PdfPageCanvas from "./studio/PdfPageCanvas";
import StickyNotePopover from "./studio/StickyNotePopover";
import ActivityDrawer from "./studio/ActivityDrawer";

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

const NOTE_COLORS = [
  { label: "Yellow", value: "#fef08a", border: "#eab308" },
  { label: "Green", value: "#bbf7d0", border: "#22c55e" },
  { label: "Blue", value: "#bfdbfe", border: "#3b82f6" },
  { label: "Orange", value: "#fed7aa", border: "#f97316" },
  { label: "Purple", value: "#e9d5ff", border: "#a855f7" },
];

const ViewPdf = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useContext(AuthContext);

  const currentUserId = user?.id || user?.ID || user?.employeeId;
  const isAdmin = user?.role === "ADMIN" || user?.ROLE === 1;

  // Viewport height tracking to prevent outer window page scroll
  const [viewportHeight, setViewportHeight] = useState("calc(100vh - 65px)");

  // PDF Document states
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfBuffer, setPdfBuffer] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // File metadata & studio states
  const [fileMetadata, setFileMetadata] = useState(null);
  const [notes, setNotes] = useState([]);
  const [comments, setComments] = useState([]);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [isAnnotationMode, setIsAnnotationMode] = useState(false);

  // Active / Selected sticky note popover
  const [selectedNote, setSelectedNote] = useState(null);
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [activeNoteId, setActiveNoteId] = useState(null);

  // New Note modal dialog states
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(null);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [newNoteColor, setNewNoteColor] = useState("#fef08a");
  const [savingNote, setSavingNote] = useState(false);

  const scrollContainerRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollRafRef = useRef(null);

  // Lock outer window scroll while in Document Studio & compute exact height below navbar
  useEffect(() => {
    const origBodyOverflow = document.body.style.overflow;
    const origHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const updateHeight = () => {
      const navEl =
        document.querySelector("nav") ||
        document.querySelector('[style*="position: sticky"]') ||
        document.querySelector('[style*="position:sticky"]');
      const navHeight = navEl ? navEl.offsetHeight : 65;
      setViewportHeight(`${window.innerHeight - navHeight}px`);
    };

    updateHeight();
    window.addEventListener("resize", updateHeight);

    return () => {
      document.body.style.overflow = origBodyOverflow;
      document.documentElement.style.overflow = origHtmlOverflow;
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  // 1. Fetch PDF binary, File metadata, Sticky notes, and Comments
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch PDF file buffer
      const pdfRes = await axios.get(`${baseURL}/files/getasignedfile/${id}`, {
        responseType: "arraybuffer",
        withCredentials: true,
      });
      setPdfBuffer(pdfRes.data);

      const loadingTask = pdfjsLib.getDocument({ data: pdfRes.data });
      const loadedPdf = await loadingTask.promise;
      setPdfDoc(loadedPdf);
      setNumPages(loadedPdf.numPages);

      // Fetch metadata in parallel
      try {
        const metaRes = await axios.get(`${baseURL}/files/details/${id}`, {
          withCredentials: true,
        });
        if (metaRes.data?.data) {
          setFileMetadata(metaRes.data.data);
        }
      } catch (err) {
        console.warn("Could not fetch extended metadata, using fallback:", err.message);
      }

      // Fetch notes
      try {
        const notesRes = await axios.get(
          `${baseURL}/annotations/notes/file/${id}`,
          { withCredentials: true }
        );
        setNotes(notesRes.data?.data || []);
      } catch (err) {
        console.warn("Notes fetch error:", err.message);
      }

      // Fetch comments
      try {
        const commentsRes = await axios.get(
          `${baseURL}/annotations/comments/file/${id}`,
          { withCredentials: true }
        );
        setComments(commentsRes.data?.data || []);
      } catch (err) {
        console.warn("Comments fetch error:", err.message);
      }

      setLoading(false);
    } catch (err) {
      console.error("Error loading PDF studio:", err);
      setError(err.response?.data?.message || err.message || "Failed to load document");
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Synchronize PDF viewport scroll with Left Thumbnail highlight
  const handleViewportScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    if (scrollRafRef.current) return;

    scrollRafRef.current = requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      if (!container || numPages <= 0) {
        scrollRafRef.current = null;
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const containerCenterY = containerRect.top + containerRect.height / 2;

      let closestPage = 1;
      let minDistance = Infinity;

      for (let p = 1; p <= numPages; p++) {
        const el = document.getElementById(`page-wrapper-${p}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          const pageCenterY = rect.top + rect.height / 2;
          const dist = Math.abs(pageCenterY - containerCenterY);
          if (dist < minDistance) {
            minDistance = dist;
            closestPage = p;
          }
        }
      }

      setCurrentPage((prev) => (prev !== closestPage ? closestPage : prev));
      scrollRafRef.current = null;
    });
  }, [numPages]);

  // Auto-scroll the active thumbnail into view in the left drawer
  useEffect(() => {
    const activeThumb = document.getElementById(`thumbnail-page-${currentPage}`);
    if (activeThumb && leftDrawerOpen) {
      activeThumb.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [currentPage, leftDrawerOpen]);

  // Navigate to specific page in viewport
  const scrollToPage = (pageNumber) => {
    isProgrammaticScrollRef.current = true;
    setCurrentPage(pageNumber);
    const element = document.getElementById(`page-wrapper-${pageNumber}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 600);
  };

  // Zoom controls
  const handleZoomIn = () => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)));
  const handleZoomOut = () => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)));
  const handleResetZoom = () => setScale(1.2);

  // PDF Download
  const handleDownload = () => {
    if (!pdfBuffer) return;
    const blob = new Blob([pdfBuffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileMetadata?.fileName || `document-${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Area Selection on canvas (triggers note creation modal)
  const handleAreaSelected = (selection) => {
    setPendingSelection(selection);
    setNewNoteContent("");
    setIsNoteDialogOpen(true);
  };

  // Save new Sticky Note to backend
  const handleCreateNote = async () => {
    if (!newNoteContent.trim() || !pendingSelection) return;
    setSavingNote(true);
    try {
      const payload = {
        pageNumber: pendingSelection.pageNumber,
        xRatio: pendingSelection.xRatio,
        yRatio: pendingSelection.yRatio,
        widthRatio: pendingSelection.widthRatio,
        heightRatio: pendingSelection.heightRatio,
        content: newNoteContent.trim(),
        color: newNoteColor,
      };

      const res = await axios.post(
        `${baseURL}/annotations/notes/file/${id}`,
        payload,
        { withCredentials: true }
      );

      const createdNote = res.data?.data;
      if (createdNote) {
        setNotes((prev) => [...prev, createdNote]);
        setActiveNoteId(createdNote.id);
      }

      setIsNoteDialogOpen(false);
      setPendingSelection(null);
      setNewNoteContent("");
      setIsAnnotationMode(false);
    } catch (err) {
      console.error("Error creating note:", err);
      alert("Failed to save note: " + (err.response?.data?.message || err.message));
    } finally {
      setSavingNote(false);
    }
  };

  // Toggle sticky note status (OPEN <-> RESOLVED)
  const handleToggleNoteStatus = async (noteId, currentStatus) => {
    try {
      const newStatus = currentStatus === "RESOLVED" ? "OPEN" : "RESOLVED";
      const res = await axios.patch(
        `${baseURL}/annotations/notes/${noteId}`,
        { status: newStatus },
        { withCredentials: true }
      );

      if (res.data?.data) {
        setNotes((prev) =>
          prev.map((n) => (n.id === noteId ? { ...n, status: newStatus } : n))
        );
      }

      if (selectedNote && selectedNote.id === noteId) {
        setSelectedNote((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      console.error("Error updating note status:", err);
    }
  };

  // Handle moving / dragging a note pin to another line or position
  const handleNoteMove = async (noteId, { xRatio, yRatio }) => {
    // 1. Optimistically update in state
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, xRatio, yRatio } : n))
    );

    if (selectedNote && selectedNote.id === noteId) {
      setSelectedNote((prev) => ({ ...prev, xRatio, yRatio }));
    }

    // 2. Persist updated position to database
    try {
      await axios.patch(
        `${baseURL}/annotations/notes/${noteId}`,
        { xRatio, yRatio },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Error persisting note position:", err);
    }
  };

  // Delete sticky note
  const handleDeleteNote = async (noteId) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await axios.delete(`${baseURL}/annotations/notes/${noteId}`, {
        withCredentials: true,
      });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (selectedNote?.id === noteId) {
        setSelectedNote(null);
        setPopoverAnchor(null);
      }
      if (activeNoteId === noteId) {
        setActiveNoteId(null);
      }
    } catch (err) {
      console.error("Error deleting note:", err);
    }
  };

  // Note clicked in canvas pin
  const handleNoteClick = (event, note) => {
    setPopoverAnchor(event.currentTarget);
    setSelectedNote(note);
    setActiveNoteId(note.id);
  };

  // Note selected from ActivityDrawer list
  const handleSelectNoteFromDrawer = (note) => {
    setActiveNoteId(note.id);
    scrollToPage(note.pageNumber);
  };

  // Add Comment or Reply
  const handleAddComment = async ({ content, parentCommentId = null }) => {
    try {
      const res = await axios.post(
        `${baseURL}/annotations/comments/file/${id}`,
        { content, parentCommentId },
        { withCredentials: true }
      );

      const newComment = res.data?.data;
      if (newComment) {
        if (parentCommentId) {
          // Nested reply: append under parent
          setComments((prev) =>
            prev.map((c) =>
              c.id === parentCommentId
                ? { ...c, replies: [...(c.replies || []), newComment] }
                : c
            )
          );
        } else {
          // Top-level comment
          setComments((prev) => [newComment, ...prev]);
        }
      }
    } catch (err) {
      console.error("Error creating comment:", err);
      alert("Failed to post comment: " + (err.response?.data?.message || err.message));
    }
  };

  // Delete Comment
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Are you sure you want to delete this comment?")) return;
    try {
      await axios.delete(`${baseURL}/annotations/comments/${commentId}`, {
        withCredentials: true,
      });

      // Filter from top-level and nested replies
      setComments((prev) =>
        prev
          .filter((c) => c.id !== commentId)
          .map((c) => ({
            ...c,
            replies: (c.replies || []).filter((r) => r.id !== commentId),
          }))
      );
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  if (!isAuthenticated) {
    navigate("/login", { replace: true });
    return null;
  }

  if (loading) {
    return (
      <Box
        sx={{
          height: viewportHeight,
          maxHeight: viewportHeight,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f8fafc",
          gap: 2,
        }}
      >
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary">
          Loading Document Studio...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, maxWidth: 600, mx: "auto", mt: 6 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
      </Box>
    );
  }

  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: viewportHeight,
        maxHeight: viewportHeight,
        width: "100%",
        overflow: "hidden",
        backgroundColor: "#f1f5f9",
      }}
    >
      {/* ============================================================== */}
      {/* TOP STUDIO TOOLBAR                                             */}
      {/* ============================================================== */}
      <Box
        sx={{
          height: 56,
          flexShrink: 0,
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          zIndex: 10,
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        {/* Left: Back button, Thumbnails toggle, Document Info */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 260 }}>
          <Tooltip title="Back">
            <IconButton size="small" onClick={() => navigate(-1)}>
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={leftDrawerOpen ? "Hide Thumbnails" : "Show Thumbnails"}>
            <IconButton
              size="small"
              color={leftDrawerOpen ? "primary" : "default"}
              onClick={() => setLeftDrawerOpen(!leftDrawerOpen)}
            >
              <ViewSidebarIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Box sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ maxWidth: 220 }}>
              {fileMetadata?.fileName || "Document"}
            </Typography>
            {fileMetadata?.voucherName && (
              <Chip
                label={fileMetadata.voucherName}
                size="small"
                variant="outlined"
                sx={{ height: 18, fontSize: "10px", mt: 0.2 }}
              />
            )}
          </Box>
        </Box>

        {/* Center: Page Navigation & Zoom controls */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Tooltip title="Previous Page">
            <span>
              <IconButton
                size="small"
                disabled={currentPage <= 1}
                onClick={() => scrollToPage(currentPage - 1)}
              >
                <NavigateBeforeIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Typography variant="body2" sx={{ minWidth: 80, textAlign: "center", fontWeight: 600 }}>
            {currentPage} / {numPages}
          </Typography>

          <Tooltip title="Next Page">
            <span>
              <IconButton
                size="small"
                disabled={currentPage >= numPages}
                onClick={() => scrollToPage(currentPage + 1)}
              >
                <NavigateNextIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Box sx={{ height: 24, width: 1, backgroundColor: "#cbd5e1", mx: 1 }} />

          <Tooltip title="Zoom Out">
            <span>
              <IconButton size="small" disabled={scale <= 0.6} onClick={handleZoomOut}>
                <ZoomOutIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Typography variant="caption" sx={{ minWidth: 44, textAlign: "center", fontWeight: 600 }}>
            {Math.round(scale * 100)}%
          </Typography>

          <Tooltip title="Zoom In">
            <span>
              <IconButton size="small" disabled={scale >= 2.5} onClick={handleZoomIn}>
                <ZoomInIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Reset Zoom">
            <IconButton size="small" onClick={handleResetZoom}>
              <FitScreenIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Right: Annotation Toggle, Download, Activity Drawer Toggle */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Button
            size="small"
            variant={isAnnotationMode ? "contained" : "outlined"}
            color={isAnnotationMode ? "warning" : "primary"}
            startIcon={<StickyNote2Icon />}
            onClick={() => setIsAnnotationMode(!isAnnotationMode)}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {isAnnotationMode ? "Drawing Note..." : "Add Note"}
          </Button>

          <Tooltip title="Download PDF">
            <IconButton size="small" color="primary" onClick={handleDownload}>
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={rightDrawerOpen ? "Hide Activity Panel" : "Show Activity Panel"}>
            <IconButton
              size="small"
              color={rightDrawerOpen ? "primary" : "default"}
              onClick={() => setRightDrawerOpen(!rightDrawerOpen)}
            >
              <ForumIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ============================================================== */}
      {/* 3-PANE WORKSPACE BODY (ZERO OUTER PAGE SCROLL)                 */}
      {/* ============================================================== */}
      <Box sx={{ flex: 1, minHeight: 0, display: "flex", overflow: "hidden", position: "relative" }}>
        {/* LEFT PANE: THUMBNAILS DRAWER (INDEPENDENT VERTICAL SCROLL) */}
        {leftDrawerOpen && (
          <Box
            sx={{
              width: 160,
              height: "100%",
              maxHeight: "100%",
              backgroundColor: "#f8fafc",
              borderRight: "1px solid #e2e8f0",
              overflowY: "auto",
              overflowX: "hidden",
              p: 1.5,
              flexShrink: 0,
            }}
          >
            <Typography
              variant="caption"
              fontWeight={700}
              color="text.secondary"
              sx={{ textTransform: "uppercase", letterSpacing: 0.5, mb: 1, display: "block" }}
            >
              Thumbnails
            </Typography>
            {pageNumbers.map((pageNum) => {
              const noteCount = notes.filter((n) => n.pageNumber === pageNum).length;
              return (
                <PdfThumbnail
                  key={pageNum}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  isActive={currentPage === pageNum}
                  noteCount={noteCount}
                  onClick={() => scrollToPage(pageNum)}
                />
              );
            })}
          </Box>
        )}

        {/* CENTER PANE: DOCUMENT VIEWPORT (INDEPENDENT SCROLL) */}
        <Box
          ref={scrollContainerRef}
          onScroll={handleViewportScroll}
          sx={{
            flex: 1,
            height: "100%",
            maxHeight: "100%",
            overflowY: "auto",
            overflowX: "auto",
            backgroundColor: "#525659",
            p: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {pageNumbers.map((pageNum) => (
            <Box
              key={pageNum}
              id={`page-wrapper-${pageNum}`}
              sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}
            >
              <PdfPageCanvas
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                scale={scale}
                isAnnotationMode={isAnnotationMode}
                notes={notes}
                activeNoteId={activeNoteId}
                onAreaSelected={handleAreaSelected}
                onNoteClick={handleNoteClick}
                onNoteMove={handleNoteMove}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
              />
            </Box>
          ))}
        </Box>

        {/* RIGHT PANE: ACTIVITY & NOTES DRAWER (INDEPENDENT SCROLL) */}
        {rightDrawerOpen && (
          <Box
            sx={{
              width: 340,
              height: "100%",
              maxHeight: "100%",
              borderLeft: "1px solid #e2e8f0",
              flexShrink: 0,
              backgroundColor: "#ffffff",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <ActivityDrawer
              notes={notes}
              comments={comments}
              fileMetadata={fileMetadata}
              activeNoteId={activeNoteId}
              onToggleNoteStatus={handleToggleNoteStatus}
              onDeleteNote={handleDeleteNote}
              onSelectNote={handleSelectNoteFromDrawer}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
            />
          </Box>
        )}
      </Box>

      {/* ============================================================== */}
      {/* STICKY NOTE POPOVER (WHEN CLICKING A PIN)                     */}
      {/* ============================================================== */}
      <StickyNotePopover
        anchorEl={popoverAnchor}
        note={selectedNote}
        onClose={() => {
          setPopoverAnchor(null);
          setSelectedNote(null);
        }}
        onToggleStatus={handleToggleNoteStatus}
        onDelete={handleDeleteNote}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
      />

      {/* ============================================================== */}
      {/* NEW STICKY NOTE MODAL DIALOG                                  */}
      {/* ============================================================== */}
      <Dialog
        open={isNoteDialogOpen}
        onClose={() => {
          setIsNoteDialogOpen(false);
          setPendingSelection(null);
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <StickyNote2Icon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Add Sticky Note
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={() => {
              setIsNoteDialogOpen(false);
              setPendingSelection(null);
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Target: Page {pendingSelection?.pageNumber || currentPage}
          </Typography>

          {/* Color Selector */}
          <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 600 }}>
            Note Color
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            {NOTE_COLORS.map((col) => (
              <Box
                key={col.value}
                onClick={() => setNewNoteColor(col.value)}
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  backgroundColor: col.value,
                  border: newNoteColor === col.value ? `3px solid ${col.border}` : "1px solid #cbd5e1",
                  cursor: "pointer",
                  transition: "transform 0.15s ease",
                  transform: newNoteColor === col.value ? "scale(1.15)" : "scale(1)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                }}
              />
            ))}
          </Stack>

          {/* Note Content Text Field */}
          <TextField
            autoFocus
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            placeholder="Type your feedback, questions, or revision requests..."
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => {
              setIsNoteDialogOpen(false);
              setPendingSelection(null);
            }}
            disabled={savingNote}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateNote}
            disabled={!newNoteContent.trim() || savingNote}
          >
            {savingNote ? "Saving..." : "Add Note"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ViewPdf;

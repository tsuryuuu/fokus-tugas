(function () {
  "use strict";

  var STORAGE_KEY = "fokustugas.v1";
  var SAVE_DELAY = 300;

  var state = {
    tasks: [],
    notes: "",
    filter: "all"
  };

  var editingId = null;
  var saveTimer = null;
  var statusTimer = null;

  var taskForm = document.getElementById("task-form");
  var taskInput = document.getElementById("task-input");
  var taskList = document.getElementById("task-list");
  var emptyState = document.getElementById("empty-state");
  var taskCounter = document.getElementById("task-counter");
  var filterButtons = document.querySelectorAll(".filter-btn");
  var notesArea = document.getElementById("notes-area");
  var notesStatus = document.getElementById("notes-status");

  function makeId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return "";
    }
  }

  function isValidTask(task) {
    return (
      task &&
      typeof task === "object" &&
      typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.done === "boolean"
    );
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return;
      }
      if (Array.isArray(parsed.tasks)) {
        state.tasks = parsed.tasks
          .filter(isValidTask)
          .map(function (task) {
            return {
              id: task.id,
              text: task.text,
              done: task.done,
              createdAt: typeof task.createdAt === "number" ? task.createdAt : Date.now()
            };
          });
      }
      if (typeof parsed.notes === "string") {
        state.notes = parsed.notes;
      }
    } catch (err) {
      state.tasks = [];
      state.notes = "";
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ tasks: state.tasks, notes: state.notes })
      );
    } catch (err) {
      /* localStorage penuh atau tidak tersedia */
    }
  }

  function scheduleSave() {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
    }
    saveTimer = setTimeout(function () {
      saveTimer = null;
      saveState();
      showSavedStatus();
    }, SAVE_DELAY);
  }

  function showSavedStatus() {
    notesStatus.textContent = "Tersimpan";
    notesStatus.classList.add("visible");
    if (statusTimer !== null) {
      clearTimeout(statusTimer);
    }
    statusTimer = setTimeout(function () {
      statusTimer = null;
      notesStatus.classList.remove("visible");
    }, 1600);
  }

  function getVisibleTasks() {
    if (state.filter === "active") {
      return state.tasks.filter(function (task) {
        return !task.done;
      });
    }
    if (state.filter === "done") {
      return state.tasks.filter(function (task) {
        return task.done;
      });
    }
    return state.tasks;
  }

  function updateCounter() {
    var activeCount = state.tasks.filter(function (task) {
      return !task.done;
    }).length;
    taskCounter.textContent = activeCount + " tugas aktif";
  }

  function updateFilters() {
    filterButtons.forEach(function (btn) {
      var isActive = btn.dataset.filter === state.filter;
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  }

  function updateEmptyState(visibleTasks) {
    if (visibleTasks.length > 0) {
      emptyState.hidden = true;
      emptyState.textContent = "";
      return;
    }
    emptyState.hidden = false;
    if (state.tasks.length === 0) {
      emptyState.textContent = "Belum ada tugas. Tambahkan tugas pertamamu di atas.";
    } else if (state.filter === "active") {
      emptyState.textContent = "Tidak ada tugas yang belum selesai.";
    } else if (state.filter === "done") {
      emptyState.textContent = "Belum ada tugas yang selesai.";
    } else {
      emptyState.textContent = "Tidak ada tugas untuk ditampilkan.";
    }
  }

  function commitEdit(task, input) {
    var newText = input.value.trim();
    if (newText.length > 0) {
      task.text = newText;
    }
    editingId = null;
    saveState();
    render();
  }

  function cancelEdit() {
    editingId = null;
    render();
  }

  function buildTaskItem(task) {
    var li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");
    li.dataset.id = task.id;

    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Tandai selesai: " + task.text);
    checkbox.addEventListener("change", function () {
      task.done = checkbox.checked;
      saveState();
      render();
    });
    li.appendChild(checkbox);

    if (editingId === task.id) {
      var editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "task-edit-input";
      editInput.value = task.text;
      editInput.maxLength = 200;
      editInput.setAttribute("aria-label", "Edit tugas");
      var finished = false;

      var finish = function (save) {
        if (finished) {
          return;
        }
        finished = true;
        if (save) {
          commitEdit(task, editInput);
        } else {
          cancelEdit();
        }
      };

      editInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      editInput.addEventListener("blur", function () {
        finish(true);
      });

      li.appendChild(editInput);
      setTimeout(function () {
        editInput.focus();
        editInput.select();
      }, 0);
    } else {
      var main = document.createElement("div");
      main.className = "task-main";
      var text = document.createElement("span");
      text.className = "task-text";
      text.textContent = task.text;
      text.addEventListener("dblclick", function () {
        editingId = task.id;
        render();
      });
      main.appendChild(text);
      var meta = document.createElement("div");
      meta.className = "task-meta";
      var dot = document.createElement("span");
      dot.className = "priority-dot";
      meta.appendChild(dot);
      var time = document.createElement("span");
      time.textContent = formatTime(task.createdAt);
      meta.appendChild(time);
      main.appendChild(meta);
      li.appendChild(main);
    }

    var actions = document.createElement("div");
    actions.className = "task-actions";

    if (editingId !== task.id) {
      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn edit";
      editBtn.innerHTML = '<i data-lucide="pencil"></i> Edit';
      editBtn.setAttribute("aria-label", "Edit tugas: " + task.text);
      editBtn.addEventListener("click", function () {
        editingId = task.id;
        render();
      });
      actions.appendChild(editBtn);
    }

    var deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn delete";
    deleteBtn.textContent = "Hapus";
    deleteBtn.setAttribute("aria-label", "Hapus tugas: " + task.text);
    deleteBtn.addEventListener("click", function () {
      state.tasks = state.tasks.filter(function (item) {
        return item.id !== task.id;
      });
      if (editingId === task.id) {
        editingId = null;
      }
      saveState();
      render();
    });
    actions.appendChild(deleteBtn);

    li.appendChild(actions);
    return li;
  }

  function render() {
    updateCounter();
    updateFilters();

    var visibleTasks = getVisibleTasks();
    taskList.textContent = "";
    visibleTasks.forEach(function (task) {
      taskList.appendChild(buildTaskItem(task));
    });
    updateEmptyState(visibleTasks);
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  taskForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = taskInput.value.trim();
    if (text.length === 0) {
      taskInput.focus();
      return;
    }
    state.tasks.push({
      id: makeId(),
      text: text,
      done: false,
      createdAt: Date.now()
    });
    taskInput.value = "";
    saveState();
    render();
    taskInput.focus();
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.filter = btn.dataset.filter;
      if (editingId !== null) {
        editingId = null;
      }
      render();
    });
  });

  notesArea.addEventListener("input", function () {
    state.notes = notesArea.value;
    scheduleSave();
  });

  window.addEventListener("pagehide", function () {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
      saveState();
    }
  });

  loadState();
  notesArea.value = state.notes;
  render();
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
})();

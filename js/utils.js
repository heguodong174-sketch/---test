// 工具函数集合

// LocalStorage 操作
const Storage = {
    // 保存数据
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('保存数据失败:', e);
            return false;
        }
    },

    // 读取数据
    get(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch (e) {
            console.error('读取数据失败:', e);
            return defaultValue;
        }
    },

    // 删除数据
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('删除数据失败:', e);
            return false;
        }
    }
};

// Toast 提示
const Toast = {
    // 显示提示
    show(message, type = 'info', duration = 3000) {
        // 创建 Toast 容器
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        // 创建 Toast 元素
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    ${this.getIcon(type)} ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        // 添加到容器
        container.appendChild(toast);

        // 初始化 Bootstrap Toast
        const bsToast = new bootstrap.Toast(toast, {
            autohide: true,
            delay: duration
        });

        // 显示 Toast
        bsToast.show();

        // 监听关闭事件，移除元素
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    },

    // 获取图标
    getIcon(type) {
        const icons = {
            success: '<i class="fas fa-check-circle me-2"></i>',
            error: '<i class="fas fa-exclamation-circle me-2"></i>',
            warning: '<i class="fas fa-exclamation-triangle me-2"></i>',
            info: '<i class="fas fa-info-circle me-2"></i>'
        };
        return icons[type] || icons.info;
    }
};

// 格式化时间
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 下载图片
function downloadImage(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `识字小报_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 显示图片查看器
function showImageViewer(url) {
    // 创建模态框
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <span class="close">&times;</span>
        <img src="${url}" alt="查看大图">
    `;

    // 添加到页面
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    // 显示图片
    modal.style.display = 'block';

    // 绑定关闭事件
    const close = modal.querySelector('.close');
    const closeHandler = () => {
        modal.style.display = 'none';
        document.body.removeChild(modal);
        document.body.style.overflow = '';
    };

    close.addEventListener('click', closeHandler);
    modal.addEventListener('click', closeHandler);

    // 阻止图片点击事件冒泡
    modal.querySelector('img').addEventListener('click', (e) => {
        e.stopPropagation();
    });
}

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 节流函数
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

// 复制到剪贴板
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        Toast.show('已复制到剪贴板', 'success');
    } catch (err) {
        // 降级方案
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        Toast.show('已复制到剪贴板', 'success');
    }
}

// 验证API密钥格式
function validateApiKey(apiKey) {
    if (!apiKey || apiKey.length < 10) {
        return false;
    }
    // 基本格式验证
    return /^[a-zA-Z0-9\-_]+$/.test(apiKey);
}

// 生成随机ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 获取URL参数
function getUrlParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

// 设置URL参数
function setUrlParam(name, value) {
    const url = new URL(window.location);
    url.searchParams.set(name, value);
    window.history.replaceState({}, '', url);
}

// 检查是否是移动设备
function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// 获取图片信息
async function getImageInfo(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = function() {
            resolve({
                width: this.width,
                height: this.height,
                aspectRatio: (this.width / this.height).toFixed(2)
            });
        };
        img.onerror = reject;
        img.src = url;
    });
}

// 创建加载动画
function createLoadingSpinner(container) {
    const spinner = document.createElement('div');
    spinner.className = 'd-flex justify-content-center align-items-center p-4';
    spinner.innerHTML = `
        <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">加载中...</span>
        </div>
    `;
    if (container) {
        container.innerHTML = '';
        container.appendChild(spinner);
    }
    return spinner;
}

// 移除加载动画
function removeLoadingSpinner(container) {
    const spinner = container?.querySelector('.spinner-border')?.parentElement;
    if (spinner) {
        spinner.remove();
    }
}

// 确认对话框
async function confirmDialog(title, text, confirmText = '确认', cancelText = '取消') {
    const result = await Swal.fire({
        title: title,
        text: text,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        customClass: {
            confirmButton: 'btn btn-primary',
            cancelButton: 'btn btn-secondary'
        }
    });
    return result.isConfirmed;
}

// 输入对话框
async function inputDialog(title, inputLabel, defaultValue = '') {
    const result = await Swal.fire({
        title: title,
        input: 'text',
        inputLabel: inputLabel,
        inputValue: defaultValue,
        showCancelButton: true,
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        customClass: {
            confirmButton: 'btn btn-primary',
            cancelButton: 'btn btn-secondary'
        }
    });
    return result.value;
}

// 导出给全局使用
window.Utils = {
    Storage,
    Toast,
    formatTime,
    formatFileSize,
    downloadImage,
    showImageViewer,
    debounce,
    throttle,
    copyToClipboard,
    validateApiKey,
    generateId,
    getUrlParam,
    setUrlParam,
    isMobile,
    getImageInfo,
    createLoadingSpinner,
    removeLoadingSpinner,
    confirmDialog,
    inputDialog
};
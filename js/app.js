// 主应用逻辑
class App {
    constructor() {
        this.currentTaskId = null;
        this.init();
    }

    // 初始化应用
    init() {
        this.bindEvents();
        this.loadApiKey();
        this.loadHistory();
        this.checkApiKeyStatus();
    }

    // 绑定事件
    bindEvents() {
        // API密钥相关
        document.getElementById('saveApiKey').addEventListener('click', () => this.saveApiKey());
        document.getElementById('toggleApiKey').addEventListener('click', () => this.toggleApiKeyVisibility());

        // 场景选择
        document.getElementById('sceneSelect').addEventListener('change', (e) => {
            if (e.target.value) {
                document.getElementById('scene').value = e.target.value;
            }
        });

        // 输入验证
        document.getElementById('scene').addEventListener('input', () => this.validateInputs());
        document.getElementById('title').addEventListener('input', () => this.validateInputs());

        // 生成按钮
        document.getElementById('generateBtn').addEventListener('click', () => this.generateImage());

        // 提示词编辑
        document.getElementById('editPromptBtn').addEventListener('click', () => this.editPrompt());

        // 结果操作
        document.getElementById('downloadBtn').addEventListener('click', () => this.downloadImage());
        document.getElementById('newGenBtn').addEventListener('click', () => this.resetForm());

        // 点击图片查看大图
        document.getElementById('resultImage').addEventListener('click', (e) => {
            Utils.showImageViewer(e.target.src);
        });

        // 页面关闭前保存
        window.addEventListener('beforeunload', () => this.saveToLocalStorage());
    }

    // 加载API密钥
    loadApiKey() {
        const apiKey = nanoBananaAPI.getApiKey();
        if (apiKey) {
            document.getElementById('apiKey').value = apiKey;
            this.checkApiKeyStatus();
        }
    }

    // 保存API密钥
    async saveApiKey() {
        const apiKey = document.getElementById('apiKey').value.trim();

        if (!apiKey) {
            Utils.Toast.show('请输入API密钥', 'warning');
            return;
        }

        if (!Utils.validateApiKey(apiKey)) {
            Utils.Toast.show('API密钥格式不正确', 'error');
            return;
        }

        try {
            nanoBananaAPI.setApiKey(apiKey);
            Utils.Toast.show('API密钥保存成功', 'success');
            this.checkApiKeyStatus();

            // 隐藏API密钥
            document.getElementById('apiKey').type = 'password';
            document.querySelector('#toggleApiKey i').className = 'fas fa-eye';
        } catch (error) {
            Utils.Toast.show('保存失败：' + error.message, 'error');
        }
    }

    // 切换API密钥可见性
    toggleApiKeyVisibility() {
        const input = document.getElementById('apiKey');
        const icon = document.querySelector('#toggleApiKey i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'fas fa-eye-slash';
        } else {
            input.type = 'password';
            icon.className = 'fas fa-eye';
        }
    }

    // 检查API密钥状态
    checkApiKeyStatus() {
        const hasApiKey = !!nanoBananaAPI.getApiKey();
        document.getElementById('generateBtn').disabled = !hasApiKey;

        if (hasApiKey) {
            document.getElementById('apiConfigCard').classList.add('border-success');
            document.querySelector('#apiConfigCard .card-header').style.backgroundColor = '#d4edda';
        }
    }

    // 验证输入
    validateInputs() {
        const scene = document.getElementById('scene').value.trim();
        const title = document.getElementById('title').value.trim();
        const hasApiKey = !!nanoBananaAPI.getApiKey();

        const isValid = scene && title && hasApiKey;
        document.getElementById('generateBtn').disabled = !isValid;

        return isValid;
    }

    // 生成图片
    async generateImage() {
        if (!this.validateInputs()) {
            Utils.Toast.show('请填写所有必要信息', 'warning');
            return;
        }

        const scene = document.getElementById('scene').value.trim();
        const title = document.getElementById('title').value.trim();
        const aspectRatio = document.getElementById('aspectRatio').value;
        const resolution = document.getElementById('resolution').value;

        // 生成提示词
        const prompt = window.promptGenerator.generate(scene, title);

        // 显示提示词预览
        this.showPromptPreview(prompt);

        // 确认生成
        const confirmed = await Utils.confirmDialog(
            '确认生成',
            `即将生成「${title}」识字小报，确定继续吗？`,
            '确定生成',
            '取消'
        );

        if (!confirmed) {
            this.hidePromptPreview();
            return;
        }

        // 显示进度
        this.showProgress();

        try {
            // 创建任务
            this.currentTaskId = await taskManager.createTask(scene, title, {
                aspectRatio,
                resolution,
                onUpdate: (result) => this.updateProgress(result),
                onSuccess: (result) => this.handleSuccess(result),
                onError: (error) => this.handleError(error)
            });

        } catch (error) {
            this.hideProgress();
            Utils.Toast.show('生成失败：' + error.message, 'error');
        }
    }

    // 显示提示词预览
    showPromptPreview(prompt) {
        const card = document.getElementById('promptPreviewCard');
        const textarea = document.getElementById('promptPreview');

        card.style.display = 'block';
        textarea.value = prompt;

        // 滚动到预览区
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // 隐藏提示词预览
    hidePromptPreview() {
        document.getElementById('promptPreviewCard').style.display = 'none';
    }

    // 编辑提示词
    async editPrompt() {
        const textarea = document.getElementById('promptPreview');
        const editedPrompt = await Utils.inputDialog(
            '编辑提示词',
            '您可以修改AI提示词以获得更好的效果',
            textarea.value
        );

        if (editedPrompt) {
            textarea.value = editedPrompt;
            Utils.Toast.show('提示词已更新', 'success');
        }
    }

    // 显示进度
    showProgress() {
        document.getElementById('progressCard').style.display = 'block';
        document.getElementById('resultCard').style.display = 'none';

        // 滚动到进度区
        document.getElementById('progressCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // 更新进度
    updateProgress(result) {
        const progressBar = document.getElementById('progressBar');
        const progressText = document.getElementById('progressText');

        let progress = 0;
        let text = '正在处理...';

        switch (result.state) {
            case 'waiting':
                progress = 20;
                text = '任务已提交，等待处理...';
                break;
            case 'processing':
                progress = 60;
                text = '正在生成图片，请稍候...';
                break;
            case 'success':
                progress = 100;
                text = '生成成功！';
                break;
            case 'fail':
                progress = 0;
                text = '生成失败';
                break;
        }

        progressBar.style.width = `${progress}%`;
        progressText.textContent = text;
    }

    // 隐藏进度
    hideProgress() {
        document.getElementById('progressCard').style.display = 'none';
    }

    // 处理成功
    handleSuccess(result) {
        this.hideProgress();
        this.hidePromptPreview();

        if (result.resultUrls && result.resultUrls.length > 0) {
            const imageUrl = result.resultUrls[0];
            this.showResult(imageUrl, result);

            // 更新历史记录
            this.loadHistory();

            Utils.Toast.show('识字小报生成成功！', 'success');
        } else {
            Utils.Toast.show('生成成功但未获取到图片', 'warning');
        }
    }

    // 处理错误
    handleError(error) {
        this.hideProgress();
        Utils.Toast.show('生成失败：' + error.message, 'error');
    }

    // 显示结果
    showResult(imageUrl, result) {
        const card = document.getElementById('resultCard');
        const image = document.getElementById('resultImage');
        const info = document.getElementById('resultInfo');

        image.src = imageUrl;

        // 显示生成信息
        const taskInfo = taskManager.getTask(this.currentTaskId);
        const costTime = result.costTime ? `${(result.costTime / 1000).toFixed(1)}秒` : '未知';
        const time = Utils.formatTime(Date.now());

        info.innerHTML = `
            <strong>主题：</strong>${taskInfo.scene}<br>
            <strong>标题：</strong>${taskInfo.title}<br>
            <strong>生成时间：</strong>${time}<br>
            <strong>耗时：</strong>${costTime}
        `;

        card.style.display = 'block';

        // 滚动到结果区
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // 下载图片
    downloadImage() {
        const image = document.getElementById('resultImage');
        const taskInfo = taskManager.getTask(this.currentTaskId);

        if (taskInfo) {
            const filename = `识字小报_${taskInfo.scene}_${taskInfo.title}_${Date.now()}.png`;
            Utils.downloadImage(image.src, filename);
        } else {
            Utils.downloadImage(image.src);
        }
    }

    // 重置表单
    resetForm() {
        document.getElementById('sceneSelect').value = '';
        document.getElementById('scene').value = '';
        document.getElementById('title').value = '';
        document.getElementById('aspectRatio').value = '3:4';
        document.getElementById('resolution').value = '2K';

        document.getElementById('promptPreviewCard').style.display = 'none';
        document.getElementById('progressCard').style.display = 'none';
        document.getElementById('resultCard').style.display = 'none';

        this.validateInputs();

        // 滚动到顶部
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 加载历史记录
    loadHistory() {
        const history = taskManager.getHistory();
        console.log('加载历史记录:', history);
        const historyList = document.getElementById('historyList');

        if (history.length === 0) {
            historyList.innerHTML = '<p class="text-muted text-center">暂无历史记录</p>';
            return;
        }

        historyList.innerHTML = '';

        history.slice(0, 12).forEach(item => {
            const col = document.createElement('div');
            col.className = 'col-6 col-md-4 col-lg-3';

            const historyItem = document.createElement('div');
            historyItem.className = 'history-item border rounded overflow-hidden';
            historyItem.style.cursor = 'pointer';

            if (item.status === 'completed' && item.result && item.result.resultUrls) {
                historyItem.innerHTML = `
                    <img src="${item.result.resultUrls[0]}" alt="${item.title}" loading="lazy">
                    <div class="overlay">
                        <div class="small">${item.title}</div>
                        <div class="small">${Utils.formatTime(item.createdAt)}</div>
                    </div>
                `;

                // 点击查看历史记录
                historyItem.addEventListener('click', () => {
                    this.showHistoryItem(item);
                });
            } else {
                historyItem.innerHTML = `
                    <div class="p-3 text-center bg-light">
                        <i class="fas fa-exclamation-triangle text-warning"></i>
                        <div class="small mt-1">${item.title}</div>
                        <div class="small text-muted">生成失败</div>
                    </div>
                `;
            }

            col.appendChild(historyItem);
            historyList.appendChild(col);
        });
    }

    // 显示历史记录项
    showHistoryItem(item) {
        if (item.result && item.result.resultUrls) {
            Utils.showImageViewer(item.result.resultUrls[0]);
        }
    }

    // 保存到本地存储
    saveToLocalStorage() {
        // 保存当前输入
        const data = {
            scene: document.getElementById('scene').value,
            title: document.getElementById('title').value,
            aspectRatio: document.getElementById('aspectRatio').value,
            resolution: document.getElementById('resolution').value
        };
        Utils.Storage.set('app_current_input', data);
    }

    // 从本地存储恢复
    restoreFromLocalStorage() {
        const data = Utils.Storage.get('app_current_input');
        if (data) {
            document.getElementById('scene').value = data.scene || '';
            document.getElementById('title').value = data.title || '';
            document.getElementById('aspectRatio').value = data.aspectRatio || '3:4';
            document.getElementById('resolution').value = data.resolution || '2K';

            this.validateInputs();
        }
    }
}

// 应用启动
document.addEventListener('DOMContentLoaded', () => {
    // 创建应用实例
    window.app = new App();

    // 恢复上次的输入
    window.app.restoreFromLocalStorage();

    // 显示欢迎提示
    const apiKey = nanoBananaAPI.getApiKey();
    if (!apiKey) {
        setTimeout(() => {
            Utils.Toast.show('欢迎使用！请先配置API密钥', 'info', 5000);
        }, 1000);
    }
});
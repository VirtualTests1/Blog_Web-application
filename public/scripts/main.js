document.addEventListener('DOMContentLoaded', function() {
    // 性能优化：使用 requestIdleCallback 延迟执行非关键初始化
    if ('requestIdleCallback' in window) {
        requestIdleCallback(function() {
            initAllFeatures();
        }, { timeout: 2000 });
    } else {
        setTimeout(initAllFeatures, 100);
    }
});

function initAllFeatures() {
    // 先初始化展开/折叠功能（这是关键功能，需要优先初始化）
    initToggleFeatures();
    
    // 初始化表单的拖拽和调整大小
    initFormInteractions();
    
    // 初始化卡片的拖拽和调整大小
    initCardInteractions();
    
    // 初始化滚动效果
    initScrollEffects();
    
    // 初始化瀑布流布局
    initMasonryLayout();
    
    // 为新添加的卡片添加颜色
    assignCardColors();
    
    // 初始化所有卡片的溢出处理
    initAllCardsOverflow();
    
    // 初始化表单大小监听（用于收起标题）
    initFormResizeObserver();
    
    // 初始化编辑功能
    initEditFeature();
    
    // 添加窗口大小变化的防抖处理
    let resizeTimeout;
    window.addEventListener('resize', function() {
        if (resizeTimeout) {
            clearTimeout(resizeTimeout);
        }
        resizeTimeout = setTimeout(function() {
            initMasonryLayout();
            initAllCardsOverflow();
        }, 150);
    });
}

// 初始化表单大小监听，用于收起标题
function initFormResizeObserver() {
    const formContainer = document.getElementById('form-container');
    if (!formContainer) return;
    
    // 检查表单大小并更新标题可见性
    function checkFormSize() {
        const formWidth = formContainer.offsetWidth;
        const formHeader = formContainer.querySelector('.form-header');
        const formHeaderSpan = formHeader ? formHeader.querySelector('span') : null;
        
        if (formHeaderSpan) {
            if (formWidth < 500) {
                // 小尺寸：隐藏标题，减少padding
                formHeaderSpan.style.display = 'none';
                formHeader.style.padding = '10px 20px 5px 20px';
            } else {
                // 正常尺寸：显示标题
                formHeaderSpan.style.display = 'block';
                formHeader.style.padding = '20px 25px 15px 25px';
            }
        }
    }
    
    // 初始检查
    checkFormSize();
    
    // 使用 ResizeObserver 监听大小变化
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(function() {
            checkFormSize();
        });
        observer.observe(formContainer);
    }
}

// 初始化表单交互
function initFormInteractions() {
    const formContainer = document.getElementById('form-container');
    if (!formContainer) return;

    // 调整大小功能 - 只允许从右边和底部调整大小，避免位置移动
    interact('.form-container.resizable')
        .resizable({
            edges: { left: false, right: true, bottom: true, top: false },
            listeners: {
                move(event) {
                    const target = event.target;
                    
                    // 只更新大小，不更新位置
                    target.style.width = event.rect.width + 'px';
                    target.style.height = event.rect.height + 'px';
                    
                    // 不更新位置，这样调整大小时表单位置不会移动
                }
            },
            modifiers: [
                interact.modifiers.restrictSize({
                    min: { width: 400, height: 250 }
                })
            ],
            inertia: true
        });

    // 拖拽功能 - 只允许在头部区域拖拽，限制在首屏内
    interact('.form-header')
        .draggable({
            inertia: true,
            modifiers: [
                interact.modifiers.restrictRect({
                    restriction: 'viewport',
                    endOnly: false
                })
            ],
            autoScroll: true,
            listeners: {
                move(event) {
                    // 拖拽头部，但移动整个表单容器
                    const target = document.getElementById('form-container');
                    if (!target) return;
                    
                    let x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
                    let y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;

                    target.style.webkitTransform = target.style.transform =
                        'translate(' + x + 'px, ' + y + 'px)';

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                }
            }
        });
}

// 初始化卡片交互 - 修复版本
function initCardInteractions() {
    // 调整大小功能 - 只允许从右边和底部调整大小
    interact('.post-card.resizable')
        .resizable({
            edges: { left: false, right: true, bottom: true, top: false },
            listeners: {
                move(event) {
                    const target = event.target;
                    
                    // 只更新卡片大小
                    target.style.width = event.rect.width + 'px';
                    target.style.height = event.rect.height + 'px';
                    
                    // 调整卡片大小时，更新内容区域的溢出处理
                    updateCardContentOverflow(target);
                    
                    // 重新布局瀑布流
                    setTimeout(initMasonryLayout, 50);
                }
            },
            modifiers: [
                interact.modifiers.restrictSize({
                    min: { width: 250, height: 150 }
                })
            ],
            inertia: true
        });

    // 拖拽排序功能 - 只允许在卡片头部拖拽
    // 关键修复：拖拽的是整个 masonry-item，而不是 post-card
    interact('.card-header')
        .draggable({
            inertia: true,
            modifiers: [
                interact.modifiers.snap({
                    targets: [
                        interact.snappers.grid({ x: 10, y: 10 })
                    ],
                    range: Infinity,
                    relativePoints: [ { x: 0, y: 0 } ]
                }),
                interact.modifiers.restrictRect({
                    restriction: document.body,
                    endOnly: false
                })
            ],
            autoScroll: true,
            listeners: {
                start(event) {
                    // 找到对应的 masonry-item 元素并添加拖拽类
                    const cardHeader = event.target;
                    const masonryItem = cardHeader.closest('.masonry-item');
                    const postCard = cardHeader.closest('.post-card');
                    
                    if (postCard) {
                        postCard.classList.add('dragging');
                    }
                    
                    // 记录原始位置，用于重置
                    if (masonryItem) {
                        masonryItem._originalTop = masonryItem.style.top;
                        masonryItem._originalLeft = masonryItem.style.left;
                    }
                },
                move(event) {
                    // 拖拽头部，但移动整个 masonry-item
                    const cardHeader = event.target;
                    const masonryItem = cardHeader.closest('.masonry-item');
                    
                    if (!masonryItem) return;
                    
                    // 计算新位置（基于原始位置的偏移）
                    // 注意：这里我们直接修改 top 和 left，而不是使用 transform
                    // 因为 masonry-item 已经是 position: absolute 定位了
                    
                    // 获取当前位置
                    const currentTop = parseFloat(masonryItem.style.top) || 0;
                    const currentLeft = parseFloat(masonryItem.style.left) || 0;
                    
                    // 更新位置
                    masonryItem.style.top = (currentTop + event.dy) + 'px';
                    masonryItem.style.left = (currentLeft + event.dx) + 'px';
                    
                    // 检测碰撞并交换位置
                    const postCard = cardHeader.closest('.post-card');
                    checkAndSwapCards(event, postCard, masonryItem);
                },
                end(event) {
                    // 移除拖拽类
                    const cardHeader = event.target;
                    const postCard = cardHeader.closest('.post-card');
                    
                    if (postCard) {
                        postCard.classList.remove('dragging');
                    }
                    
                    // 重新布局瀑布流（这会重置所有 masonry-item 的位置）
                    setTimeout(initMasonryLayout, 100);
                }
            }
        });
}

// 检查并交换卡片位置 - 修复版本
function checkAndSwapCards(event, draggingCard, draggingMasonryItem) {
    if (!draggingCard || !draggingMasonryItem) return;
    
    const allCards = document.querySelectorAll('.post-card:not(.dragging)');
    
    const draggingRect = draggingCard.getBoundingClientRect();
    const draggingCenterX = draggingRect.left + draggingRect.width / 2;
    const draggingCenterY = draggingRect.top + draggingRect.height / 2;
    
    for (const card of allCards) {
        const cardRect = card.getBoundingClientRect();
        
        if (draggingCenterX >= cardRect.left && 
            draggingCenterX <= cardRect.right &&
            draggingCenterY >= cardRect.top && 
            draggingCenterY <= cardRect.bottom) {
            
            // 交换 masonry-item 的内容
            const parent1 = draggingCard.parentElement;
            const parent2 = card.parentElement;
            
            if (parent1 !== parent2) {
                // 获取两个 masonry-item
                const item1 = draggingCard.closest('.masonry-item');
                const item2 = card.closest('.masonry-item');
                
                if (item1 && item2) {
                    // 保存两个 masonry-item 的内容
                    const content1 = item1.innerHTML;
                    const content2 = item2.innerHTML;
                    
                    // 交换内容
                    item1.innerHTML = content2;
                    item2.innerHTML = content1;
                    
                    // 重新初始化新内容的事件监听器
                    reInitCardInteractions(item1);
                    reInitCardInteractions(item2);
                }
            }
            
            break;
        }
    }
}

// 重新初始化单个卡片的交互
function reInitCardInteractions(container) {
    if (!container) return;
    
    // 重新初始化编辑按钮
    const editBtn = container.querySelector('.edit-btn');
    if (editBtn) {
        // 移除旧的事件监听器（通过克隆元素）
        const newEditBtn = editBtn.cloneNode(true);
        editBtn.parentNode.replaceChild(newEditBtn, editBtn);
        
        // 添加新的事件监听器
        newEditBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // 获取卡片ID
            const postCard = this.closest('.post-card');
            if (postCard) {
                const postId = postCard.getAttribute('data-post-id');
                if (postId) {
                    startInlineEdit(postId, postCard);
                }
            }
        });
    }
    
    // 重新初始化删除按钮
    const deleteForm = container.querySelector('form[action="/delete"]');
    if (deleteForm) {
        deleteForm.addEventListener('submit', function(e) {
            // 可以在这里添加确认对话框
        });
    }
}

// 初始化滚动效果
function initScrollEffects() {
    const formContainer = document.getElementById('form-container');
    const floatingForm = document.getElementById('floating-form');
    
    if (!formContainer || !floatingForm) return;
    
    // 检查是否已经克隆过表单（避免重复克隆）
    let formClone = document.getElementById('floating-form-content');
    if (!formClone) {
        // 克隆表单到悬浮栏
        formClone = formContainer.cloneNode(true);
        formClone.id = 'floating-form-content';
        formClone.classList.add('floating-form-content');
        
        // 移除克隆元素中的ID（避免ID重复）
        const elementsWithId = formClone.querySelectorAll('[id]');
        elementsWithId.forEach(function(el) {
            // 为克隆的元素添加前缀，避免ID重复
            const originalId = el.id;
            el.id = 'floating-' + originalId;
            // 同时更新相关的 for 属性
            if (el.tagName === 'LABEL' && el.getAttribute('for')) {
                el.setAttribute('for', 'floating-' + el.getAttribute('for'));
            }
            // 移除拖拽相关的类和属性，避免冲突
            el.classList.remove('draggable', 'resizable');
            el.removeAttribute('data-x');
            el.removeAttribute('data-y');
            el.style.transform = 'none';
        });
        
        floatingForm.appendChild(formClone);
        
        // 为克隆的表单初始化展开/折叠功能
        initFloatingFormToggle(formClone);
    }
    
    // 隐藏克隆的表单中的个人信息部分（默认）
    const floatingPersonalInfo = formClone.querySelector('#floating-personal-info-section');
    if (floatingPersonalInfo) {
        floatingPersonalInfo.classList.add('collapsed');
    }
    
    // 为悬浮表单添加展开按钮功能
    const expandBtn = document.getElementById('expand-form');
    if (expandBtn && !expandBtn._hasClickListener) {
        expandBtn._hasClickListener = true;
        expandBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            floatingForm.classList.toggle('expanded');
            this.textContent = floatingForm.classList.contains('expanded') ? '收起' : '展开';
        });
    }
    
    // 滚动监听 - 使用防抖优化
    let lastScrollTop = 0;
    let isFormVisible = true;
    let scrollTimeout;
    
    function handleScroll() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const formTop = formContainer.offsetTop;
        const formHeight = formContainer.offsetHeight;
        
        // 判断是否滚动出首屏
        if (scrollTop > formTop + formHeight && isFormVisible) {
            // 滚动出首屏，显示悬浮栏
            formContainer.style.opacity = '0';
            formContainer.style.pointerEvents = 'none';
            floatingForm.classList.remove('hidden');
            floatingForm.classList.add('slide-down');
            isFormVisible = false;
        } else if (scrollTop <= formTop && !isFormVisible) {
            // 滚回首屏，隐藏悬浮栏
            formContainer.style.opacity = '1';
            formContainer.style.pointerEvents = 'auto';
            floatingForm.classList.add('hidden');
            floatingForm.classList.remove('slide-down');
            isFormVisible = true;
        }
        
        lastScrollTop = scrollTop;
    }
    
    // 使用被动监听器提高滚动性能
    window.addEventListener('scroll', function() {
        if (scrollTimeout) {
            clearTimeout(scrollTimeout);
        }
        scrollTimeout = setTimeout(handleScroll, 16); // ~60fps
    }, { passive: true });
}

// 为克隆的悬浮表单初始化展开/折叠功能
function initFloatingFormToggle(formClone) {
    if (!formClone) return;
    
    const toggleBtn = formClone.querySelector('#floating-toggle-personal-info');
    const personalInfoSection = formClone.querySelector('#floating-personal-info-section');
    
    if (toggleBtn && personalInfoSection && !toggleBtn._hasClickListener) {
        toggleBtn._hasClickListener = true;
        toggleBtn.addEventListener('click', function(e) {
            // 阻止事件冒泡，防止触发拖拽
            e.stopPropagation();
            
            personalInfoSection.classList.toggle('collapsed');
            const toggleIcon = this.querySelector('.toggle-icon');
            if (toggleIcon) {
                toggleIcon.textContent = personalInfoSection.classList.contains('collapsed') ? '▼' : '▲';
            }
        });
        
        // 为输入框添加点击事件，防止触发拖拽
        const inputs = personalInfoSection.querySelectorAll('input, textarea, button');
        inputs.forEach(function(input) {
            input.addEventListener('click', function(e) {
                e.stopPropagation();
            });
            input.addEventListener('mousedown', function(e) {
                e.stopPropagation();
            });
        });
    }
}

// 初始化展开/折叠功能 - 修复版本
function initToggleFeatures() {
    // 为主表单初始化展开/折叠功能
    const toggleBtn = document.getElementById('toggle-personal-info');
    const personalInfoSection = document.getElementById('personal-info-section');
    
    if (toggleBtn && personalInfoSection && !toggleBtn._hasClickListener) {
        toggleBtn._hasClickListener = true;
        toggleBtn.addEventListener('click', function(e) {
            // 阻止事件冒泡，防止触发拖拽
            e.stopPropagation();
            e.preventDefault();
            
            personalInfoSection.classList.toggle('collapsed');
            const toggleIcon = this.querySelector('.toggle-icon');
            if (toggleIcon) {
                toggleIcon.textContent = personalInfoSection.classList.contains('collapsed') ? '▼' : '▲';
            }
        });
        
        // 为输入框和按钮添加点击事件，防止触发拖拽
        const inputs = personalInfoSection.querySelectorAll('input, textarea, button, label');
        inputs.forEach(function(input) {
            if (!input._hasClickListener) {
                input._hasClickListener = true;
                input.addEventListener('click', function(e) {
                    e.stopPropagation();
                });
                input.addEventListener('mousedown', function(e) {
                    e.stopPropagation();
                });
                input.addEventListener('focus', function(e) {
                    e.stopPropagation();
                });
            }
        });
    }
    
    // 为表单内容区域添加阻止事件冒泡
    const formContent = document.querySelector('.form-content');
    if (formContent && !formContent._hasClickListener) {
        formContent._hasClickListener = true;
        formContent.addEventListener('click', function(e) {
            e.stopPropagation();
        });
        formContent.addEventListener('mousedown', function(e) {
            e.stopPropagation();
        });
    }
}

// 初始化编辑功能
function initEditFeature() {
    // 为所有编辑按钮添加点击事件
    const editButtons = document.querySelectorAll('.edit-btn');
    
    editButtons.forEach(function(btn) {
        if (!btn._hasEditListener) {
            btn._hasEditListener = true;
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                // 获取卡片ID
                const postCard = this.closest('.post-card');
                if (postCard) {
                    const postId = postCard.getAttribute('data-post-id');
                    if (postId) {
                        startInlineEdit(postId, postCard);
                    }
                }
            });
        }
    });
}

// 开始内联编辑
function startInlineEdit(postId, postCard) {
    if (!postId || !postCard) return;
    
    // 保存原始内容
    postCard._originalContent = postCard.innerHTML;
    
    // 创建编辑表单
    const editForm = document.createElement('form');
    editForm.className = 'inline-edit-form';
    editForm.setAttribute('data-post-id', postId);
    
    // 添加隐藏的ID字段
    const idInput = document.createElement('input');
    idInput.type = 'hidden';
    idInput.name = 'id';
    idInput.value = postId;
    editForm.appendChild(idInput);
    
    // 添加编辑字段容器
    const editContainer = document.createElement('div');
    editContainer.className = 'edit-container';
    
    // 添加个人信息编辑区域
    const personalInfoDiv = document.createElement('div');
    personalInfoDiv.className = 'edit-personal-info';
    personalInfoDiv.innerHTML = `
        <div class="edit-section-title">个人信息</div>
        <div class="edit-fields">
            <div class="edit-field">
                <label>姓:</label>
                <input type="text" name="fName" required placeholder="输入姓氏">
            </div>
            <div class="edit-field">
                <label>名:</label>
                <input type="text" name="lName" required placeholder="输入名字">
            </div>
            <div class="edit-field">
                <label>用户名:</label>
                <input type="text" name="username" required placeholder="输入用户名">
            </div>
        </div>
    `;
    editContainer.appendChild(personalInfoDiv);
    
    // 添加内容编辑区域
    const messageDiv = document.createElement('div');
    messageDiv.className = 'edit-message';
    messageDiv.innerHTML = `
        <div class="edit-section-title">内容</div>
        <div class="edit-field">
            <textarea name="message" required placeholder="编辑内容..." rows="4"></textarea>
        </div>
    `;
    editContainer.appendChild(messageDiv);
    
    // 添加按钮区域
    const btnDiv = document.createElement('div');
    btnDiv.className = 'edit-buttons';
    btnDiv.innerHTML = `
        <button type="submit" class="save-btn">保存</button>
        <button type="button" class="cancel-btn">取消</button>
    `;
    editContainer.appendChild(btnDiv);
    
    editForm.appendChild(editContainer);
    
    // 清空卡片并添加编辑表单
    postCard.innerHTML = '';
    postCard.appendChild(editForm);
    
    // 预填充表单数据（通过获取数据或从DOM解析）
    // 这里我们需要从服务器获取数据，或者从原始内容解析
    // 为了简单起见，我们先获取原始内容中的数据
    fillEditFormWithData(postCard._originalContent, editForm);
    
    // 添加取消按钮事件
    const cancelBtn = editForm.querySelector('.cancel-btn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            cancelInlineEdit(postCard);
        });
    }
    
    // 添加表单提交事件
    editForm.addEventListener('submit', function(e) {
        e.preventDefault();
        e.stopPropagation();
        submitInlineEdit(this, postCard);
    });
    
    // 为编辑表单中的所有元素添加阻止事件冒泡
    const allElements = editForm.querySelectorAll('*');
    allElements.forEach(function(el) {
        el.addEventListener('click', function(e) {
            e.stopPropagation();
        });
        el.addEventListener('mousedown', function(e) {
            e.stopPropagation();
        });
    });
}

// 从原始内容解析并填充编辑表单
function fillEditFormWithData(originalContent, editForm) {
    // 创建临时元素来解析原始内容
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = originalContent;
    
    // 解析用户信息
    const userNameEl = tempDiv.querySelector('.user-name');
    const userUsernameEl = tempDiv.querySelector('.user-username');
    
    if (userNameEl) {
        const fullName = userNameEl.textContent.trim();
        const nameParts = fullName.split(' ');
        if (nameParts.length >= 2) {
            const fNameInput = editForm.querySelector('input[name="fName"]');
            const lNameInput = editForm.querySelector('input[name="lName"]');
            if (fNameInput) fNameInput.value = nameParts[0];
            if (lNameInput) lNameInput.value = nameParts.slice(1).join(' ');
        }
    }
    
    if (userUsernameEl) {
        const username = userUsernameEl.textContent.trim().replace('@', '');
        const usernameInput = editForm.querySelector('input[name="username"]');
        if (usernameInput) usernameInput.value = username;
    }
    
    // 解析消息内容
    const messageEl = tempDiv.querySelector('.message-text');
    if (messageEl) {
        const message = messageEl.textContent.trim();
        const messageTextarea = editForm.querySelector('textarea[name="message"]');
        if (messageTextarea) messageTextarea.value = message;
    }
}

// 取消内联编辑
function cancelInlineEdit(postCard) {
    if (!postCard || !postCard._originalContent) return;
    
    // 恢复原始内容
    postCard.innerHTML = postCard._originalContent;
    
    // 重新初始化事件监听器
    reInitCardInteractions(postCard);
}

// 提交内联编辑
function submitInlineEdit(editForm, postCard) {
    if (!editForm || !postCard) return;
    
    // 获取表单数据
    const formData = new FormData(editForm);
    const postId = editForm.getAttribute('data-post-id');
    
    // 转换为URL编码的表单数据
    const urlEncodedData = new URLSearchParams(formData).toString();
    
    // 发送POST请求到 /update
    fetch('/update', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: urlEncodedData
    })
    .then(function(response) {
        // 检查响应状态
        if (response.ok) {
            // 刷新页面以显示更新后的内容
            // 或者我们可以尝试更新DOM而不刷新
            window.location.reload();
        } else {
            throw new Error('更新失败');
        }
    })
    .catch(function(error) {
        console.error('编辑提交错误:', error);
        alert('更新失败，请重试');
        cancelInlineEdit(postCard);
    });
}

// 更新卡片内容溢出处理
function updateCardContentOverflow(card) {
    if (!card) return;
    
    const messageText = card.querySelector('.message-text');
    const userName = card.querySelector('.user-name');
    const userUsername = card.querySelector('.user-username');
    const timestamp = card.querySelector('.timestamp');
    const cardFooter = card.querySelector('.card-footer');
    
    // 检查卡片尺寸
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;
    
    // 根据卡片尺寸动态调整样式
    if (messageText) {
        if (cardWidth < 350 || cardHeight < 200) {
            // 小尺寸：使用省略号
            messageText.classList.add('text-ellipsis');
            messageText.style.display = '-webkit-box';
            messageText.style.webkitLineClamp = '2';
            messageText.style.webkitBoxOrient = 'vertical';
            messageText.style.overflow = 'hidden';
            messageText.style.textOverflow = 'ellipsis';
        } else {
            // 正常尺寸：显示全部
            messageText.classList.remove('text-ellipsis');
            messageText.style.display = 'block';
            messageText.style.webkitLineClamp = 'initial';
            messageText.style.overflow = 'visible';
        }
    }
    
    // 处理用户名
    if (userName) {
        if (cardWidth < 320) {
            userName.classList.add('text-ellipsis-single');
            userName.style.maxWidth = '100px';
        } else if (cardWidth < 400) {
            userName.classList.add('text-ellipsis-single');
            userName.style.maxWidth = '150px';
        } else {
            userName.classList.remove('text-ellipsis-single');
            userName.style.maxWidth = '200px';
        }
    }
    
    // 处理用户@名
    if (userUsername) {
        if (cardWidth < 350) {
            userUsername.classList.add('text-ellipsis-single');
            userUsername.style.maxWidth = '80px';
        } else {
            userUsername.classList.remove('text-ellipsis-single');
            userUsername.style.maxWidth = '150px';
        }
    }
    
    // 处理时间戳
    if (timestamp && cardFooter) {
        if (cardWidth < 380) {
            timestamp.style.display = 'none';
        } else {
            timestamp.style.display = 'inline';
        }
    }
    
    // 处理卡片底部按钮
    if (cardFooter) {
        if (cardWidth < 320) {
            cardFooter.style.flexDirection = 'column';
            cardFooter.style.alignItems = 'flex-start';
            cardFooter.style.gap = '10px';
        } else {
            cardFooter.style.flexDirection = 'row';
            cardFooter.style.alignItems = 'center';
            cardFooter.style.gap = '10px';
        }
    }
}

// 为所有卡片添加溢出处理
function initAllCardsOverflow() {
    const cards = document.querySelectorAll('.post-card');
    cards.forEach(function(card) {
        updateCardContentOverflow(card);
    });
}

// 初始化瀑布流布局
function initMasonryLayout() {
    const container = document.getElementById('posts-container');
    if (!container) return;
    
    const items = container.querySelectorAll('.masonry-item');
    if (items.length === 0) return;
    
    // 计算列数
    const containerWidth = container.offsetWidth;
    const itemWidth = items[0].offsetWidth + 20; // 加上间距
    const columns = Math.max(1, Math.floor(containerWidth / itemWidth));
    
    // 初始化列高度
    const columnHeights = new Array(columns).fill(0);
    
    // 使用 requestAnimationFrame 优化布局性能
    requestAnimationFrame(function() {
        // 定位每个项目
        items.forEach(function(item) {
            // 找到最短的列
            let minHeight = Math.min(...columnHeights);
            let minColumn = columnHeights.indexOf(minHeight);
            
            // 设置位置
            const left = minColumn * itemWidth;
            item.style.position = 'absolute';
            item.style.left = `${left}px`;
            item.style.top = `${minHeight}px`;
            
            // 更新列高度
            columnHeights[minColumn] += item.offsetHeight + 20; // 加上间距
            
            // 更新卡片内容溢出处理
            const card = item.querySelector('.post-card');
            if (card) {
                updateCardContentOverflow(card);
            }
        });
        
        // 设置容器高度
        container.style.height = `${Math.max(...columnHeights)}px`;
    });
}

// 为卡片分配颜色
function assignCardColors() {
    const cards = document.querySelectorAll('.post-card');
    const colors = [
        { bg: '#FFE5E5', border: '#FFB3B3' },
        { bg: '#E5F3FF', border: '#B3D9FF' },
        { bg: '#E5FFE5', border: '#B3FFB3' },
        { bg: '#FFF5E5', border: '#FFE0B3' },
        { bg: '#F5E5FF', border: '#D9B3FF' },
        { bg: '#E5FFF5', border: '#B3FFD9' },
        { bg: '#FFE5F5', border: '#FFB3E0' },
        { bg: '#E5E5FF', border: '#B3B3FF' }
    ];
    
    cards.forEach(function(card, index) {
        const colorIndex = index % colors.length;
        const color = colors[colorIndex];
        
        card.style.backgroundColor = color.bg;
        card.style.borderColor = color.border;
        
        // 为头像设置对比色
        const avatar = card.querySelector('.user-avatar');
        if (avatar) {
            avatar.style.backgroundColor = color.border;
        }
    });
}

// 页面加载完成后初始化卡片溢出处理
window.addEventListener('load', function() {
    setTimeout(function() {
        initAllCardsOverflow();
    }, 200);
});